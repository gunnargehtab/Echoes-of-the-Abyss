/**
 * The Ledger 5 — docs/mission-tolerance.md, and the two rules its choice
 * stands on. (`missionTolerance.test.ts` is the tolerance *predicate*'s
 * suite; this file is the mission named after the same procedure.)
 *
 * - **The roof is the ledger** (§4, §11): the root aperture's water admits
 *   nothing above 1,900 m, so the 2D delivery region is depth-honest — and
 *   the crush arithmetic the writ reads out is the shared model's own figure.
 * - **The ground stands where it stood** (§11, #1145): drawn in shapes, every
 *   seat, sound, marker, pack and mission region is pinned to the region,
 *   floor and ceiling under it, with the throat the works' only door.
 * - **A beat never fails an objective the player has met** — the runtime's
 *   monotonicity invariant, held against `objective` beats, which is what
 *   keeps a sealed aperture sealed when the spent barge wanders.
 * - **A fired choice retires its group** (types.ts, `choiceGroup`): rows
 *   sharing one condition fire together, and the mirror's rows are retired on
 *   the same pass, never to fire.
 * - **An idle writ signs nothing** — the seventeen-minute run closes Lost,
 *   with both apertures written down beneath the register's longest entry
 *   since Kell.
 * - **The writ says how it stands** (#2576) — the pour's clock, the advice as
 *   it ends, the sealed aperture's silence, and the orders a loss closes.
 * - **A pack stands on each road** (§7, #2577) — played alone, led, silent and
 *   late, because the document says what becomes of each. None of the packs
 *   came near enough to turn on a haul before that, and no run was ever bitten.
 */

import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  Biome,
  DEPTH_BANDS,
  DepthBand,
  FaunaSpecies,
  MissionOutcome,
  ObjectiveStatus,
  ResolutionTier,
  SIM,
  crushAttritionPerSecond,
  faunaStatsFor,
  type EchoSnapshot,
} from '@echoes/shared';
import { defineQuery } from 'bitecs';
import { Fauna, Health, Position, StaticEmitter } from '../src/sim/components.ts';
import { Match } from '../src/sim/match.ts';
import { missionMapById, terrainFor } from '../src/sim/maps/index.ts';
import { LEDGER_TOLERANCE, PROLOGUE_SORROWGATE } from '../src/sim/missions/index.ts';
import { MissionRuntime, type MissionCommandSink } from '../src/sim/missions/runtime.ts';
import { Terrain, shapeContains } from '../src/sim/terrain.ts';
import { createSimWorld } from '../src/sim/world.ts';
import type { MissionDefinition, MissionLine } from '../src/sim/missions/index.ts';

const placed = defineQuery([StaticEmitter, Position]);
const creatures = defineQuery([Fauna, Health]);
const STEP_MS = 1000 / SIM.TICK_HZ;
const ECHO_TICK_INTERVAL = Math.round(SIM.TICK_HZ / SIM.ECHO_HZ);
const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;

function withNodules(tick: number, nodules: number): EchoSnapshot {
  return {
    tick,
    units: [],
    structures: [],
    ordnance: [],
    contacts: [],
    peakSig: 0,
    berths: { used: 0, granted: 0 },
    refits: [],
    nodules,
    crystal: 0,
    biomass: 0,
    exposure: { tier: ResolutionTier.Silent, trackedCount: 0 },
    selfEvents: [],
    draw: { capacity: 0, demand: 0, satisfaction: 1 },
    driftHealth: [],
    shoals: [],
    jellies: [],
    hazards: [],
    marks: [],
  };
}

const SINK: MissionCommandSink = {
  applyMove: () => {},
  applyDepth: () => true,
  applySilent: () => {},
  applyPing: () => {},
};

describe('the ledger is terrain — docs/mission-tolerance.md §4, §11', () => {
  it('admits nothing to the root aperture that has not crossed the line', () => {
    const terrain = terrainFor(missionMapById(LEDGER_TOLERANCE.mapId)!);
    const root = LEDGER_TOLERANCE.regions.find((region) => region.id === 'root-aperture')!;
    const x = root.x + root.widthM / 2;
    const y = root.y + root.heightM / 2;
    assert.ok(!terrain.admits(x, y, 1000), 'the aperture was reachable above the roof');
    assert.ok(!terrain.admits(x, y, 1850), 'the roof stands at nineteen hundred, not the line');
    assert.ok(terrain.admits(x, y, 2000), 'the delivery water itself does not admit the barge');
  });

  it("states the writ's arithmetic with the model's own figure", () => {
    // §12: "a hull spends four points a second of what does not heal" — a
    // PR-2 hull one band over its rating, per the shared model.
    assert.equal(crushAttritionPerSecond(2, 2000), 4);
    assert.equal(crushAttritionPerSecond(2, 1750), 0, 'above the line the ledger is shut');
  });
});

describe('the ground the writ stands on — §11, drawn in shapes (#1145)', () => {
  // Asked of the cell, never the point: a point inside a polygon's bounds can
  // stand in a cell the polygon does not claim (terrain.ts, `shapeContains`).
  const map = missionMapById(LEDGER_TOLERANCE.mapId)!;
  const terrain = terrainFor(map);
  const cols = map.widthM / map.cellM;
  const rows = map.heightM / map.cellM;
  const centre = (m: number) => (Math.floor(m / map.cellM) + 0.5) * map.cellM;
  const cellKey = (x: number, y: number) =>
    `${Math.floor(x / map.cellM)},${Math.floor(y / map.cellM)}`;
  /** The region that painted the cell under a point: the last whose shape holds its centre. */
  const regionAt = (x: number, y: number): string => {
    let name = '';
    for (const region of map.regions) {
      if (shapeContains(region, centre(x), centre(y))) name = region.note!.split(' — ')[0]!;
    }
    return name;
  };
  const groundAt = (x: number, y: number) => [
    regionAt(x, y),
    terrain.floorAt(x, y),
    terrain.ceilingAt(x, y),
  ];
  const missionRegion = (id: string) => LEDGER_TOLERANCE.regions.find((r) => r.id === id)!;
  /** Every cell centre a mission region holds. */
  const cellsOf = (id: string): [number, number][] => {
    const cells: [number, number][] = [];
    for (let y = map.cellM / 2; y < map.heightM; y += map.cellM) {
      for (let x = map.cellM / 2; x < map.widthM; x += map.cellM) {
        if (shapeContains(missionRegion(id), x, y)) cells.push([x, y]);
      }
    }
    return cells;
  };
  const column = LEDGER_TOLERANCE.parties.find((party) => party.slot === 0)!;
  const holding = LEDGER_TOLERANCE.parties.find((party) => party.slot === 2)!;
  const emitter = (tag: string) => holding.emitters!.find((e) => e.tag === tag)!;
  const marker = (id: string) => LEDGER_TOLERANCE.markers.find((m) => m.id === id)!;
  /**
   * Each pack's authored legs, from where the mission last put it, at the depth the beat drives
   * it to or the species' own. The last press names a place for a hound that is dead by then.
   */
  type Point = { x: number; y: number };
  const packLegs: { tag: string; tick: number; from: Point; to: Point; depthM: number }[] = [];
  {
    const at = new Map<string, Point>();
    for (const beat of LEDGER_TOLERANCE.beats) {
      if (beat.kind !== 'creature') continue;
      const { tag, atTick: tick, driveTo: to } = beat;
      const depthM = to.depthM ?? faunaStatsFor(FaunaSpecies.Draymaw).workingDepthM;
      for (const from of [beat.spawnAt, at.get(tag)]) {
        if (from !== undefined) packLegs.push({ tag, tick, from, to, depthM });
      }
      at.set(tag, to);
    }
  }
  const LAST_PRESS = T(15, 30);
  /** Cells reached from a point at one depth, cell by cell through water that admits it. */
  const reach = (x: number, y: number, depth: number): Set<string> => {
    const start = [Math.floor(x / map.cellM), Math.floor(y / map.cellM)] as const;
    const seen = new Set([`${start[0]},${start[1]}`]);
    const queue: (readonly [number, number])[] = [start];
    while (queue.length > 0) {
      const [cx, cy] = queue.shift()!;
      for (const [nx, ny] of [
        [cx + 1, cy],
        [cx - 1, cy],
        [cx, cy + 1],
        [cx, cy - 1],
      ] as const) {
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        if (seen.has(`${nx},${ny}`) || !terrain.admitsCell(nx, ny, depth)) continue;
        seen.add(`${nx},${ny}`);
        queue.push([nx, ny]);
      }
    }
    return seen;
  };

  it("seats the column, its Foundry and the packs' last press on the Works Yard", () => {
    const spawn = map.spawns[0]!;
    const lastPress = packLegs.filter((leg) => leg.tick === LAST_PRESS);
    assert.equal(new Set(lastPress.map((leg) => leg.tag)).size, 2, 'the last press grew or shrank');
    for (const [what, x, y] of [
      ['the spawn', spawn.x, spawn.y],
      ['its Foundry', spawn.x + spawn.foundryOffsetX, spawn.y + spawn.foundryOffsetY],
      ['the yard marker', marker('yard').x, marker('yard').y],
      ...column.units.map((unit) => [unit.tag, unit.x, unit.y] as const),
      ...lastPress.map((leg) => [`${leg.tag}'s last press`, leg.to.x, leg.to.y] as const),
    ] as const) {
      assert.deepEqual(groundAt(x, y), ['The Works Yard', 1200, 0], `${what} left the yard`);
    }
    for (const unit of column.units) {
      assert.ok(terrain.admits(unit.x, unit.y, unit.depthM), `${unit.tag} is seated in rock`);
    }
  });

  it('pours on exactly the cells the Works Yard paints', () => {
    for (let y = map.cellM / 2; y < map.heightM; y += map.cellM) {
      for (let x = map.cellM / 2; x < map.widthM; x += map.cellM) {
        assert.equal(
          shapeContains(missionRegion('the-yard'), x, y),
          regionAt(x, y) === 'The Works Yard',
          `the cell at ${x},${y} is on one of the two and not the other`
        );
      }
    }
  });

  it("keeps Vayle's alarm and frame on the Upper Berths, above the layer", () => {
    const alarm = emitter('breach-alarm');
    assert.deepEqual(groundAt(alarm.x, alarm.y), ['The Upper Berths', 1050, 0]);
    assert.ok(terrain.admits(alarm.x, alarm.y, alarm.depthM), 'the alarm is in rock');
    const section = marker('section');
    assert.deepEqual(groundAt(section.x, section.y), ['The Upper Berths', 1050, 0]);
    const frame = cellsOf('section-frame');
    assert.equal(frame.length, 6, "the frame's region changed size");
    for (const [x, y] of frame) {
      assert.deepEqual(groundAt(x, y), ['The Upper Berths', 1050, 0], `the frame at ${x},${y}`);
    }
  });

  it('keeps the complaint in the throat and the root aperture under the roof', () => {
    const complaint = emitter('root-complaint');
    assert.deepEqual(groundAt(complaint.x, complaint.y), ['The Throat', 2100, 0]);
    assert.ok(
      terrain.admits(complaint.x, complaint.y, complaint.depthM),
      'the complaint is in rock'
    );
    assert.deepEqual(groundAt(marker('root').x, marker('root').y), ['The Underworks', 2100, 1900]);
    // §12: the escorts go to the throat's edge, and no point of that ring is over the shaft.
    const edge = marker('throat-edge');
    for (let a = 0; a < 2 * Math.PI; a += Math.PI / 36) {
      const x = edge.x + 0.99 * edge.radiusM * Math.cos(a);
      const y = edge.y + 0.99 * edge.radiusM * Math.sin(a);
      assert.deepEqual(groundAt(x, y), ['The Face', 1300, 0], `the throat's edge at ${x},${y}`);
    }
    const root = cellsOf('root-aperture');
    assert.equal(root.length, 2, "the aperture's region changed size");
    for (const [x, y] of root) {
      assert.deepEqual(groundAt(x, y), ['The Underworks', 2100, 1900], `the root at ${x},${y}`);
      // Directly under the throat: the aperture is the throat's two columns, a row down.
      assert.deepEqual(groundAt(x, y - map.cellM), ['The Throat', 2100, 0]);
    }
  });

  it('keeps the first pack on the wall and the second in the throat, in vein water that admits them', () => {
    const before = packLegs.filter((leg) => leg.tick < LAST_PRESS);
    assert.equal(before.length, 9, "the packs' authored legs grew or shrank");
    for (const { tag, from, to } of before) {
      const grounds = [from, to].map(({ x, y }) => regionAt(x, y));
      if (tag.startsWith('pack-two')) assert.deepEqual(grounds, ['The Throat', 'The Throat'], tag);
      // Vayle's road leaves the Face for the berths on its last stretch.
      else assert.equal(grounds[0], 'The Face', tag);
    }
    for (const leg of packLegs) {
      for (let i = 0; i <= 100; i++) {
        const x = leg.from.x + ((leg.to.x - leg.from.x) * i) / 100;
        const y = leg.from.y + ((leg.to.y - leg.from.y) * i) / 100;
        assert.equal(terrain.biomeAt(x, y), Biome.ThermalVein, `${leg.tag} crosses ${x},${y}`);
        assert.ok(terrain.admits(x, y, leg.depthM), `${leg.tag} meets rock at ${x},${y}`);
      }
    }
  });

  it('opens the works only through the throat, and reaches the frame under no roof', () => {
    // §4: reaching the root means the dive, through the throat. A door into
    // the works is a face between a roofed cell and unroofed water deep
    // enough to meet the roofed band; there are exactly two, the throat's.
    const mid = (c: number) => (c + 0.5) * map.cellM;
    const doors: string[] = [];
    for (let cy = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        if (terrain.ceilingAt(mid(cx), mid(cy)) === 0) continue;
        for (const [nx, ny] of [
          [cx + 1, cy],
          [cx - 1, cy],
          [cx, cy + 1],
          [cx, cy - 1],
        ] as const) {
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
          if (terrain.ceilingAt(mid(nx), mid(ny)) > 0) continue;
          if (terrain.floorAt(mid(nx), mid(ny)) < 1900) continue;
          doors.push(`${regionAt(mid(nx), mid(ny))} ${nx},${ny}`);
        }
      }
    }
    assert.deepEqual(doors.sort(), ['The Throat 7,6', 'The Throat 8,6']);
    // The root: reached from the throat at the delivery depth, shut above the roof.
    const deep = reach(2000, 1625, 2000);
    for (const [x, y] of cellsOf('root-aperture')) {
      assert.ok(deep.has(cellKey(x, y)), `the root at ${x},${y} is cut off`);
      assert.ok(!terrain.admits(x, y, 1850), 'the roof stands at nineteen hundred, not the line');
    }
    // §4: Vayle's frame is whole water all the way, reached from the yard at
    // the alarm's depth through no roofed cell.
    const spawn = map.spawns[0]!;
    const shallow = reach(spawn.x, spawn.y, emitter('breach-alarm').depthM);
    for (const [x, y] of cellsOf('section-frame')) {
      assert.ok(shallow.has(cellKey(x, y)), `the frame at ${x},${y} is cut off`);
    }
    for (const at of shallow) {
      const [cx, cy] = at.split(',').map(Number) as [number, number];
      assert.equal(terrain.ceilingAt(mid(cx), mid(cy)), 0, `a roof over the haul at ${at}`);
    }
  });

  it('narrows the open face to two rows under the frame, and leaves four east of the yard', () => {
    const faceRows = (x: number) => {
      let count = 0;
      for (let y = map.cellM / 2; y < map.heightM; y += map.cellM) {
        if (regionAt(x, y) === 'The Face') count++;
      }
      return count;
    };
    const frame = missionRegion('section-frame');
    for (let x = frame.x + map.cellM / 2; x < frame.x + frame.widthM; x += map.cellM) {
      assert.equal(faceRows(x), 2, `the face under the frame at x=${x}`);
    }
    for (let x = 2500 + map.cellM / 2; x < map.widthM; x += map.cellM) {
      assert.equal(faceRows(x), 4, `the face east of the yard at x=${x}`);
    }
  });

  it("keeps the overhang's new lip off every line from the column to what it hears", () => {
    // The lip took five cells of Face at PF 0.45 and made them Coral Ruins at
    // 0.80. No line from where the column is seated, a marker or a mission
    // region's cell to the alarm, the complaint or a pack's authored position
    // crosses Coral Ruins north of the throat's southern edge, at 1,750 m.
    const from: (readonly [number, number])[] = [
      [map.spawns[0]!.x, map.spawns[0]!.y],
      ...column.units.map((unit) => [unit.x, unit.y] as const),
      ...LEDGER_TOLERANCE.markers.map((m) => [m.x, m.y] as const),
      ...['the-yard', 'section-frame', 'root-aperture'].flatMap(cellsOf),
    ];
    const to: (readonly [number, number])[] = [
      ...holding.emitters!.map((e) => [e.x, e.y] as const),
      ...packLegs.flatMap((leg) => [
        [leg.from.x, leg.from.y] as const,
        [leg.to.x, leg.to.y] as const,
      ]),
    ];
    for (const [ax, ay] of from) {
      for (const [bx, by] of to) {
        for (let i = 0; i <= 200; i++) {
          const x = ax + ((bx - ax) * i) / 200;
          const y = ay + ((by - ay) * i) / 200;
          if (y >= 1750) continue;
          assert.notEqual(
            terrain.biomeAt(x, y),
            Biome.CoralRuins,
            `the line ${ax},${ay} to ${bx},${by} crosses the lip at ${x},${y}`
          );
        }
      }
    }
  });
});

describe('the choice, as rules — types.ts `choiceGroup`, and the Met guard', () => {
  it('fires co-conditioned rows together, then retires the rest of the group for good', () => {
    const fixture: MissionDefinition = {
      ...PROLOGUE_SORROWGATE,
      id: 'test-choice-group',
      arrayTag: undefined,
      sweep: undefined,
      lifts: undefined,
      regions: [],
      markers: [],
      parties: [],
      beats: [],
      objectives: [
        {
          id: 'stand',
          text: 'Stand the watch.',
          initial: ObjectiveStatus.Pending,
          predicate: { kind: 'endure', ticks: T(60) },
        },
      ],
      conditionalBeats: [
        // Two rows on one condition, sharing the group: both fire, together,
        // before the group closes behind them.
        {
          kind: 'say',
          speaker: 'The record',
          text: 'The first entered.',
          note: '',
          when: { kind: 'deliver', account: 'nodules', amount: 50 },
          choiceGroup: 'the-choice',
        },
        {
          kind: 'say',
          speaker: 'The record',
          text: 'The second entered.',
          note: '',
          when: { kind: 'deliver', account: 'nodules', amount: 50 },
          choiceGroup: 'the-choice',
        },
        // The mirror: a different condition that will come true two seconds
        // in, retired before it can — never to fire.
        {
          kind: 'say',
          speaker: 'The record',
          text: 'The mirror entered.',
          note: '',
          when: { kind: 'endure', ticks: 2 * SIM.TICK_HZ },
          choiceGroup: 'the-choice',
        },
      ],
    };
    const runtime = new MissionRuntime(fixture);
    const world = createSimWorld(Terrain.demo(), 1 / SIM.TICK_HZ, 3);
    const lines: MissionLine[] = [];
    for (let pass = 1; pass <= 4 * SIM.ECHO_HZ; pass++) {
      world.tick = pass * ECHO_TICK_INTERVAL;
      runtime.tick(world, SINK, withNodules(world.tick, 100));
      lines.push(...runtime.takeLines());
    }
    assert.deepEqual(
      lines.map((line) => line.text),
      ['The first entered.', 'The second entered.'],
      'the co-conditioned rows fire together and the retired mirror stays silent'
    );
  });

  it('never fails an objective the player has met', () => {
    const fixture: MissionDefinition = {
      ...PROLOGUE_SORROWGATE,
      id: 'test-met-guard',
      arrayTag: undefined,
      sweep: undefined,
      lifts: undefined,
      regions: [],
      markers: [],
      parties: [],
      beats: [],
      objectives: [
        {
          id: 'sealed',
          text: 'Set the casting.',
          initial: ObjectiveStatus.Pending,
          predicate: { kind: 'deliver', account: 'nodules', amount: 50 },
        },
        {
          id: 'stand',
          text: 'Stand the watch.',
          initial: ObjectiveStatus.Pending,
          predicate: { kind: 'endure', ticks: T(60) },
        },
      ],
      conditionalBeats: [
        {
          // Holds two seconds after 'sealed' has already latched Met.
          kind: 'objective',
          id: 'sealed',
          status: ObjectiveStatus.Failed,
          note: '',
          when: { kind: 'endure', ticks: 2 * SIM.TICK_HZ },
        },
      ],
    };
    const runtime = new MissionRuntime(fixture);
    const world = createSimWorld(Terrain.demo(), 1 / SIM.TICK_HZ, 3);
    for (let pass = 1; pass <= 4 * SIM.ECHO_HZ; pass++) {
      world.tick = pass * ECHO_TICK_INTERVAL;
      runtime.tick(world, SINK, withNodules(world.tick, 100));
    }
    const sealed = runtime.currentView?.objectives.find((o) => o.id === 'sealed');
    assert.equal(
      sealed?.status,
      ObjectiveStatus.Met,
      'a beat rewrote history the player had already made'
    );
  });
});

describe('the writ, run out — docs/mission-tolerance.md §8', () => {
  it('reads an idle writ as no seal set, both apertures written down', () => {
    const map = missionMapById(LEDGER_TOLERANCE.mapId)!;
    const match = new Match(map, { mission: LEDGER_TOLERANCE, fauna: false, seed: 53 });
    for (let tick = 0; tick <= T(17, 30); tick++) {
      match.update(STEP_MS);
      if (match.missionOver !== null) break;
    }
    const result = match.missionOver;
    assert.ok(result !== null, 'the water never stopped');
    assert.equal(result.outcome, MissionOutcome.Lost, 'an unsigned order read as something else');
    assert.match(result.epilogue, /longest entry since Kell/);
    assert.match(result.epilogue, /The root is written down/);
    assert.match(result.epilogue, /The section is written down/);
  });
});

const YARD = [2000, 1000] as const;
const FRAME = [875, 500] as const;
/** A click inside the root's ring lands on the overhang, and orders the depth of its underside. */
const ROOT = [2000, 1875, 1900] as const;
/** The ring the root's row sends the escorts to. The section's sends them to the frame's own (§12). */
const THROATS_EDGE = [2000, 1375] as const;

/** The writ under way, driven a stretch at a time and read off the player's own panel. */
function writ() {
  const map = missionMapById(LEDGER_TOLERANCE.mapId)!;
  const match = new Match(map, { mission: LEDGER_TOLERANCE, fauna: false, seed: 53 });
  const player = LEDGER_TOLERANCE.playerSlot;
  const lines: MissionLine[] = [];
  let own: EchoSnapshot | undefined;
  const run = (seconds: number, until: () => boolean = () => false): void => {
    for (let i = 0; i < seconds * SIM.TICK_HZ && match.missionOver === null && !until(); i++) {
      own = match.update(STEP_MS)?.get(player) ?? own;
      lines.push(...match.takeMissionLines());
    }
  };
  const to = (seconds: number): void => run(seconds - match.world.tick / SIM.TICK_HZ);
  run(1);
  const barge = own!.units.find((unit) => unit.callsign === 'Casting Barge')!.id;
  const escorts = own!.units.map((unit) => unit.id).filter((id) => id !== barge);
  /** One click on the ground there, with the barge in hand. */
  const send = ([x, y, depthM]: readonly [number, number, number?]): void =>
    match.orderMoves(player, [barge], x, y, false, depthM ?? match.world.terrain.floorAt(x, y));
  /** The same click with every escort in hand and `ENGAGE` armed. Under a roof it orders the roof's depth. */
  const engage = ([x, y]: readonly [number, number]): void => {
    const { terrain } = match.world;
    const depthM = terrain.ceilingAt(x, y) || terrain.floorAt(x, y);
    for (const id of escorts) match.orderAttackMove(player, id, x, y, false, depthM);
  };
  /** A haul as §7 has it: the escorts first, by way of that place, and the barge 20 s behind. */
  const lead = (at: readonly [number, number], place: readonly [number, number, number?]): void => {
    engage(at);
    run(20);
    send(place);
  };
  const row = (id: string) => match.missionView!.objectives.find((o) => o.id === id)!;
  const said = (start: string) => lines.find((line) => line.text.startsWith(start));
  /** Whether that aperture's own sound is still going, on its own pattern. */
  const sounds = (tag: string): boolean => {
    const { x, y } = LEDGER_TOLERANCE.parties
      .flatMap((party) => party.emitters ?? [])
      .find((emitter) => emitter.tag === tag)!;
    let heard = false;
    for (const eid of placed(match.world)) {
      if (Position.x[eid] !== x || Position.y[eid] !== y) continue;
      heard = StaticEmitter.active[eid] === 1;
    }
    return heard;
  };
  return {
    ...{ match, run, to, barge, escorts, send, engage, lead },
    ...{ row, said, sounds, own: () => own! },
  };
}

describe('what the writ tells the player as it runs (#2576)', () => {
  it('runs a clock on the pour, stops it with the barge, and says when it is aboard', () => {
    const { run, to, send, row, own, barge } = writ();
    assert.equal(own().units.find((unit) => unit.id === barge)!.callsign, 'Casting Barge');
    assert.deepEqual(row('the-casting').lift, {
      callsign: 'Casting Barge',
      phase: 'cutting',
      sig: 70,
    });
    // The lift is credited a pass at a time, so its end is a pass either side of the minute.
    assert.ok(Math.abs(row('the-casting').endsAtTick! - T(1, 30)) <= 2 * ECHO_TICK_INTERVAL);
    to(45);
    send([2000, 1350]);
    run(12);
    const paused = row('the-casting').lift!;
    assert.equal(paused.phase, 'paused');
    assert.ok(paused.remainingS! >= 40 && paused.remainingS! <= 45, `${paused.remainingS} s left`);
    send(YARD);
    run(80, () => row('the-casting').status === ObjectiveStatus.Met);
    run(0.2);
    assert.equal(row('the-casting').lift!.phase, 'delivered', 'aboard');
  });

  it('gives the advice as the casting comes aboard, and never after the choice', () => {
    const { to, run, lead, said, row } = writ();
    to(91);
    const advice = said('Below the line your hulls spend');
    assert.ok(advice !== undefined, 'Ohlen spoke as the pour ended');
    lead(FRAME, FRAME);
    run(60, () => row('the-section').status === ObjectiveStatus.Met);
    run(0.2);
    const entered = said('Entered.');
    assert.ok(entered !== undefined, 'the premise: a direct run has set the casting');
    assert.ok(entered.tick < T(2, 30), 'the premise: before the clock would have spoken');
    assert.ok(advice.tick < entered.tick);
  });

  it('quiets a sealed aperture, and speaks no stage two over a sealed frame', () => {
    const { to, run, lead, said, row, sounds } = writ();
    to(91);
    assert.ok(sounds('breach-alarm') && sounds('root-complaint'), 'the premise: both sound');
    lead(FRAME, FRAME);
    run(60, () => row('the-section').status === ObjectiveStatus.Met);
    run(0.4);
    assert.ok(!sounds('breach-alarm'), 'the alarm stops with the frame sealed');
    assert.ok(sounds('root-complaint'), 'and the aperture that was written down sounds on');
    to(11 * 60 + 1);
    assert.equal(said('Stage two is in the frame'), undefined);
  });

  it('quiets the root instead when the root is sealed, and stage two still comes', () => {
    const { to, run, lead, said, row, sounds } = writ();
    to(91);
    lead(THROATS_EDGE, ROOT);
    run(60, () => row('the-root').status === ObjectiveStatus.Met);
    run(0.4);
    assert.ok(!sounds('root-complaint'));
    assert.ok(sounds('breach-alarm'), 'the section goes on sounding');
    assert.equal(row('the-section').status, ObjectiveStatus.Failed);
    assert.equal(row('the-section').text, 'The section is written down.');
    to(11 * 60 + 1);
    assert.ok(said('Stage two is in the frame') !== undefined);
  });

  it('orders no delivery of a casting that is lost, and leaves the close on the clock', () => {
    const { match, to, run, barge, row } = writ();
    to(95);
    Health.hp[barge] = 0;
    run(0.4);
    for (const [id, text] of [
      ['the-root', 'The root is written down.'],
      ['the-section', 'The section is written down.'],
    ] as const) {
      assert.equal(row(id).status, ObjectiveStatus.Failed, id);
      assert.equal(row(id).text, text);
      assert.match(row(id).gloss!, /^No casting is left .*T\+17:00/);
    }
    assert.equal(row('the-casting').status, ObjectiveStatus.Met, 'it was poured');
    assert.equal(match.missionOver, null);
  });

  it('says it is lost when the barge goes before the pour is done', () => {
    const { run, barge, row } = writ();
    Health.hp[barge] = 0;
    run(0.4);
    assert.equal(row('the-casting').status, ObjectiveStatus.Failed);
    assert.equal(row('the-casting').lift!.phase, 'lost');
    assert.equal(row('the-root').status, ObjectiveStatus.Failed);
  });
});

describe('a pack on each road the casting can take — §7 (#2577)', () => {
  const ROADS = [
    { name: "Vayle's road", to: FRAME, id: 'the-section', first: FRAME },
    { name: 'the throat', to: ROOT, id: 'the-root', first: THROATS_EDGE },
  ] as const;
  const LINE_M = DEPTH_BANDS[DepthBand.Abyssal].min;
  const hounds = (match: Match): number =>
    [...creatures(match.world)].filter((eid) => Health.hp[eid]! > 0).length;

  /** The writ with the casting just aboard, and a haul that says whether anything bit the barge. */
  function poured() {
    const play = writ();
    const { run, to, row, barge } = play;
    to(89);
    run(5, () => row('the-casting').status === ObjectiveStatus.Met);
    assert.equal(row('the-casting').status, ObjectiveStatus.Met, 'the premise: it is aboard');
    const haul = (
      { to: place, id, first }: (typeof ROADS)[number],
      how: 'alone' | 'silent' | 'led' = 'alone'
    ) => {
      let bitten = false;
      let hull = Health.hp[barge]!;
      if (how === 'silent') {
        play.match.setSilentRunning(LEDGER_TOLERANCE.playerSlot, barge, true);
      }
      if (how === 'led') play.lead(first, place);
      else play.send(place);
      const sealed = (): boolean => row(id).status === ObjectiveStatus.Met;
      run(90, () => {
        // Nothing but a bite takes hull above the line (§4).
        if (Health.hp[barge]! < hull && Position.depth[barge]! <= LINE_M) bitten = true;
        hull = Health.hp[barge]!;
        return sealed() || hull <= 0;
      });
      run(0.4);
      return { bitten, sealed: sealed(), afloat: hull > 0 };
    };
    return { ...play, haul };
  }

  it('takes a barge that sets out alone as the pour ends, on either road', () => {
    for (const road of ROADS) {
      const { haul, row } = poured();
      const went = haul(road);
      assert.ok(went.bitten, `${road.name}: nothing bit it`);
      assert.ok(!went.sealed && !went.afloat, `${road.name}: it got through`);
      assert.equal(row('the-root').status, ObjectiveStatus.Failed);
      assert.equal(row('the-section').status, ObjectiveStatus.Failed);
    }
  });

  it('lets it by twenty seconds behind escorts sent first by ENGAGE, and keeps them afloat', () => {
    for (const road of ROADS) {
      const { haul, run, escorts } = poured();
      const went = haul(road, 'led');
      assert.ok(went.sealed, `${road.name}: the flagship run correctly is the answer`);
      assert.ok(!went.bitten, `${road.name}: and nothing bit the barge`);
      run(60);
      for (const id of escorts) {
        assert.ok(Health.hp[id]! > 0, `${road.name}: an escort was lost`);
        assert.ok(Position.depth[id]! < LINE_M, `${road.name}: an escort went under the line`);
      }
    }
  });

  it('loses nobody to a player who does as a delivery row says, from the second it appears', () => {
    // §12. Both rows are open from 00:00, so each is obeyed from there: the escorts to the ring the
    // row goes by way of, or to its own, and not before the hour it gives. Without that ring and that
    // hour the root's row would send them under the overhang, and the crush would have them.
    for (const { id, to: place, name } of ROADS) {
      for (const south of [-0.9, 0, 0.9]) {
        const { run, engage, send, row, barge, escorts } = writ();
        const { gloss, markerId, viaMarkerId } = row(id);
        const ring = LEDGER_TOLERANCE.markers.find((m) => m.id === (viaMarkerId ?? markerId))!;
        const aboard = (): boolean => row('the-casting').status === ObjectiveStatus.Met;
        if (/^Once poured, /.test(gloss!)) run(100, aboard);
        engage([ring.x, ring.y + south * ring.radiusM]);
        run(20);
        run(100, aboard);
        send(place);
        run(90, () => row(id).status === ObjectiveStatus.Met || Health.hp[barge]! <= 0);
        assert.equal(row(id).status, ObjectiveStatus.Met, `${name}: the casting was not set`);
        run(60);
        for (const escort of escorts) {
          assert.ok(Health.hp[escort]! > 0, `${name}: an escort was lost at ${ring.name}`);
          assert.ok(Position.depth[escort]! < LINE_M, `${name}: an escort is in the crush`);
        }
      }
    }
  });

  it("passes Vayle's pack unheard in Silent Running, and cannot dive to the root that way", () => {
    const [vayle, throat] = ROADS;
    const quiet = poured().haul(vayle, 'silent');
    assert.ok(quiet.sealed && !quiet.bitten, 'a silent barge was heard on the level road');
    const loud = poured().haul(throat, 'silent');
    assert.ok(loud.bitten && !loud.sealed, 'the dive ends the silence, and the pack is there');
  });

  it('is heard at a name before the casting is aboard, and bites nobody at rest in the yard', () => {
    const { match, to, own, barge, escorts } = writ();
    const all = [barge, ...escorts];
    const whole = all.map((id) => Health.hp[id]!);
    to(88);
    const heard = own().contacts.filter((contact) => contact.fauna === FaunaSpecies.Draymaw);
    assert.equal(heard.length, 6, '§5: two packs of three, each classified');
    assert.equal(heard.filter(({ x }) => x < 1500).length, 3, 'three to the west, by the frame');
    assert.equal(heard.filter(({ y }) => y > 1500).length, 3, 'and three in the throat');
    to(160);
    assert.equal(hounds(match), 0, '§7: escorts at rest have shelled both roads clear');
    all.forEach((id, i) => assert.ok(Health.hp[id]! >= whole[i]!, `hull ${i} was bitten at rest`));
  });

  it('leaves either road to a barge that waited for it', () => {
    for (const road of ROADS) {
      const { haul, to } = poured();
      to(140);
      const went = haul(road);
      assert.ok(went.sealed && !went.bitten, `${road.name}: still shut at 02:20`);
    }
  });

  it('spends on a clean root run what the writ says it does', () => {
    const { haul, to, run, send, barge } = poured();
    to(140);
    assert.ok(haul(ROADS[1]).sealed, 'the premise: the root is sealed');
    send([...YARD, 1100]);
    run(60, () => Position.depth[barge]! <= LINE_M);
    // The crush is the only thing that touched it, at §4's four points a second.
    const spent = 300 - Health.hp[barge]!;
    const belowS = spent / crushAttritionPerSecond(2, 2000);
    assert.ok(belowS > 10 && belowS < 20, `${belowS.toFixed(1)} s below the line`);
    assert.ok(spent > 300 / 7 && spent < 300 / 4, `${spent.toFixed(0)} of 300 hull: a fifth`);
    assert.match(
      LEDGER_TOLERANCE.briefing!.join('\n'),
      /The root run is roughly fifteen seconds below the line, driven clean\./
    );
  });

  it('presses at 15:30 whatever the escort has killed', () => {
    const { match, to, own } = writ();
    to(15 * 60 + 29);
    assert.equal(hounds(match), 0, 'the premise: both packs are dead');
    to(15 * 60 + 45);
    assert.equal(hounds(match), 2, 'one hound off each road');
    const heard = own().contacts.filter((contact) => contact.fauna === FaunaSpecies.Draymaw);
    assert.equal(heard.length, 2, '§8: the warning in front of the whistle is heard');
  });

  it('sends the escorts first while one is afloat, and no order to an escort that is gone', () => {
    const { run, row, escorts } = writ();
    for (const objective of LEDGER_TOLERANCE.objectives.slice(1)) {
      assert.equal(
        row(objective.id).gloss,
        objective.gloss,
        'the opening line, and the briefing’s'
      );
    }
    assert.match(row('the-root').gloss!, /escorts on ENGAGE/);
    for (const id of escorts.slice(1)) Health.hp[id] = 0;
    run(0.4);
    assert.match(row('the-root').gloss!, /escorts on ENGAGE/, 'one is still an escort');
    assert.equal(row('the-root').viaMarkerId, 'throat-edge', 'and the chart rings where it goes');
    Health.hp[escorts[0]!] = 0;
    run(0.4);
    assert.match(row('the-root').gloss!, /^With no escort left/);
    assert.equal(row('the-root').viaMarkerId, undefined, 'nobody is left to send there');
    assert.match(row('the-section').gloss!, /in Silent Running/);
    for (const id of ['the-root', 'the-section']) {
      assert.doesNotMatch(row(id).gloss!, /ENGAGE|clear/, `${id} still sends somebody first`);
    }
  });

  it('heads the best ending there is with §8’s own name for it', () => {
    const doc = readFileSync(
      new URL('../../../docs/mission-tolerance.md', import.meta.url),
      'utf8'
    );
    const named = LEDGER_TOLERANCE.partialHeading;
    assert.equal(named, 'One order signed');
    assert.ok(
      doc.includes(`| **${named}** | The casting set in either aperture |`),
      '§8 renamed it'
    );
  });
});
