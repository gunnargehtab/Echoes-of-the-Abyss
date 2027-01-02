/**
 * Marks the chart carries over the water: the ping preview's rings, a mission's named
 * markers, and where a marker's name may stand. The searchlight's three tests stand in
 * that last suite, where they were written.
 *
 * One of the renderer smoke files: `rendererSmoke.test.ts` says what the stand-ins
 * are and why every budget here is counted rather than timed.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { Container, Graphics, Text } from 'pixi.js';
import type { Camera, InstancedMesh, Material, Mesh, Object3D, Scene } from 'three';
import {
  HIGH_GRAPHICS,
  ACTIVE_SONAR,
  Faction,
  HAZARDS,
  HazardPhase,
  MovementHoldReason,
  ResolutionTier,
  StructureKind,
  UnitKind,
  ObjectiveForm,
  ObjectiveStatus,
  type HazardKind,
  type MissionView,
  type OwnUnit,
} from '@echoes/shared';
import { dispatchWindow } from './support/headless.ts';
import { cannedSnapshot, cannedTerrain } from './support/cannedMatch.ts';
import { collarRadius, SELECTION_GAP_M } from '../src/game/EchoRenderer.ts';
import { ENVIRONMENT_PROPS } from '../src/game/environment.ts';
import type { EnvironmentLayer } from '../src/game/environmentLayer.ts';
import {
  buildTemplate as buildPropTemplate,
  primeEnvTemplate,
  resetEnvironmentModels,
  templateLighting,
} from '../src/game/environmentModels.ts';
import { CAST_LAYER } from '../src/game/searchlightCast.ts';
import { searchlightCount } from '../src/game/searchlights.ts';
import { menuBox } from '../src/game/consoleLayout.ts';
import {
  CONSOLE_HEIGHT,
  HINT_LINE_HEIGHT,
  RIBBON_UNITS,
  TOP_BAR_HEIGHT,
} from '../src/game/uiScale.ts';
import { clipSegment } from '../src/game/rimClip.ts';
import { HULL_LENGTH_M } from '../src/game/silhouettes.ts';
import type { RosterBatches } from '../src/game/rosterBatches.ts';
import { buildTemplate, instantiate } from '../src/game/rosterModels.ts';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { UI } from '../src/game/palette.ts';
import { type Booted, boot } from './support/rendererSmoke.ts';

describe('the ping preview rings the hull that pings (#1330)', () => {
  it('rings the hull P pings from and no other, however many are selected', async () => {
    // docs/ui-ux.md §6: "two rings on the terrain at the emitting unit", and P
    // sends one ping. The preview used to ring every selected hull, so five
    // self-reveals promised a cost the ping did not pay, or not where shown.
    const world = await boot();
    try {
      type Chart = {
        selected: Set<number>;
        units: OwnUnit[];
        drawnPosition(unit: OwnUnit): { x: number; y: number };
        drawRings(): void;
        traceCircle(
          g: Graphics,
          cx: number,
          cy: number,
          radiusM: number,
          ...rest: unknown[]
        ): boolean;
      };
      const chart = world.chart as unknown as Chart;
      // Every circle the latest ring pass traced, by centre and radius, and
      // only that pass's: hazards and fauna trace circles of their own in the
      // same frame. The real pass runs; this only reads what it asked for.
      const traced: Array<{ x: number; y: number; radiusM: number }> = [];
      let inRingPass = false;
      const drawRings = chart.drawRings.bind(chart);
      const traceCircle = chart.traceCircle.bind(chart);
      chart.drawRings = () => {
        traced.length = 0;
        inRingPass = true;
        try {
          drawRings();
        } finally {
          inRingPass = false;
        }
      };
      chart.traceCircle = (g, cx, cy, radiusM, ...rest) => {
        if (inRingPass) traced.push({ x: cx, y: cy, radiusM });
        return traceCircle(g, cx, cy, radiusM, ...rest);
      };

      world.frame(2);
      dispatchWindow('keydown', { code: 'Digit0' });
      world.frame(1);
      assert.ok(chart.selected.size >= 2, 'the premise: several hulls selected');
      dispatchWindow('keydown', { code: 'AltLeft' });
      world.frame(2);
      const ringsOf = (radiusM: number) => traced.filter((circle) => circle.radiusM === radiusM);
      const rings = {
        reveal: ringsOf(ACTIVE_SONAR.REVEAL_RADIUS_M),
        'self-reveal': ringsOf(ACTIVE_SONAR.SELF_REVEAL_RADIUS_M),
      };
      dispatchWindow('keyup', { code: 'AltLeft' });

      // The hull the ping actually goes out from.
      dispatchWindow('keydown', { code: 'KeyP' });
      const pinger = chart.units.find((unit) => unit.id === world.log.first('onPing')?.[0]);
      assert.ok(pinger !== undefined, 'the premise: P pinged a selected hull');
      const at = chart.drawnPosition(pinger);
      for (const [name, drawn] of Object.entries(rings)) {
        assert.equal(drawn.length, 1, `one hull pings, so one ${name} ring is drawn`);
        assert.deepEqual(
          { x: drawn[0]!.x, y: drawn[0]!.y },
          { x: at.x, y: at.y },
          `the ${name} ring is round the hull P pings from`
        );
      }
    } finally {
      dispatchWindow('keyup', { code: 'AltLeft' });
      world.teardown();
    }
  });
});

/**
 * A mission's named places on the chart — docs/ui-ux.md §10.5 (#1611). A
 * newcomer told to hold *at the arch* held under it for ten minutes without
 * knowing it was there. Driven through the real draw pass on the canned match,
 * with the marker laid round its first hull so the ring and its name are on
 * screen.
 */
describe("a mission's named markers on the chart (#1611)", () => {
  type Chart = {
    units: OwnUnit[];
    markNames: Container;
    drawMissionMarks(): void;
    traceCircle(g: Graphics, cx: number, cy: number, radiusM: number, ...rest: unknown[]): boolean;
  };

  /** The canned match with a mission view, and every circle the marker pass traced. */
  async function charted(view: (at: { x: number; y: number }) => MissionView) {
    const world = await boot();
    const chart = world.chart as unknown as Chart;
    const traced: Array<{ x: number; y: number; radiusM: number }> = [];
    let inPass = false;
    const pass = chart.drawMissionMarks.bind(chart);
    const traceCircle = chart.traceCircle.bind(chart);
    chart.drawMissionMarks = () => {
      traced.length = 0;
      inPass = true;
      try {
        pass();
      } finally {
        inPass = false;
      }
    };
    chart.traceCircle = (g, cx, cy, radiusM, ...rest) => {
      if (inPass) traced.push({ x: cx, y: cy, radiusM });
      return traceCircle(g, cx, cy, radiusM, ...rest);
    };
    world.frame(2);
    const hull = chart.units[0]!;
    world.chart.setMissionMarkers(view({ x: hull.x, y: hull.y }));
    world.frame(2);
    const names = (chart.markNames.children as Text[])
      .filter((name) => name.visible)
      .map((name) => name.text);
    return { world, traced, names };
  }

  const ARCH = (at: { x: number; y: number }, name: string | null = 'The arch') => ({
    id: 'arch',
    label: "The arch. The flight's water is under its south face.",
    ...(name === null ? {} : { name }),
    x: at.x,
    y: at.y,
    radiusM: 350,
  });
  const view = (over: Partial<MissionView>): MissionView => ({
    missionId: 'sorrowgate',
    tick: 0,
    objectives: [],
    markers: [],
    locks: [],
    held: [],
    sigBudget: 20,
    debtS: 0,
    ...over,
  });
  const station = (status: ObjectiveStatus) => ({
    id: 'station',
    text: 'The flight holds at the arch.',
    status,
    markerId: 'arch',
  });

  it('rings and names a marker an open row names', async () => {
    const { world, traced, names } = await charted((at) =>
      view({ objectives: [station(ObjectiveStatus.Pending)], markers: [ARCH(at)] })
    );
    try {
      assert.equal(traced.length, 1, 'one ring, round the marker');
      assert.equal(traced[0]!.radiusM, 350, 'at the marker radius, in true metres');
      assert.deepEqual(names, ['The arch'], 'and its name above it');
    } finally {
      world.teardown();
    }
  });

  it('takes it off the chart once the row is met', async () => {
    const { world, traced, names } = await charted((at) =>
      view({ objectives: [station(ObjectiveStatus.Met)], markers: [ARCH(at)] })
    );
    try {
      assert.equal(traced.length, 0, 'a met row sends the player nowhere');
      assert.deepEqual(names, []);
    } finally {
      world.teardown();
    }
  });

  it('rings a place one hull is to hold a tone at, which no row names itself (#2581)', async () => {
    // The row that counts Prospect's six faces points at the terraces, and each face is a place.
    const ring = { label: 'A face.', radiusM: 300 };
    const { world, traced, names } = await charted((at) =>
      view({
        objectives: [{ id: 'the-field', text: 'Read the faces.', status: ObjectiveStatus.Pending }],
        markers: [
          { ...ring, id: 'face-2', name: 'West face 2', ...at, taker: { unitId: 1 } },
          // And one that waits for no hull is still only its row's to draw.
          { ...ring, id: 'face-3', name: 'West face 3', ...at, radiusM: 400 },
        ],
      })
    );
    try {
      assert.deepEqual(
        traced.map((circle) => circle.radiusM),
        [300]
      );
      assert.deepEqual(names, ['West face 2']);
    } finally {
      world.teardown();
    }
  });

  it('names only the rings of the hull in hand, and draws the others’ (#2668)', async () => {
    // Nineteen names over one line of rings, and the hint lists the four that are this hull's.
    const ring = { label: 'A name.', radiusM: 100 };
    const names = ['Sera Tessaly', 'Fen Tessaly', 'Ilar Orme', 'The middle'];
    const world = await boot();
    const chart = world.chart as unknown as Chart & { selected: Set<number> };
    try {
      world.frame(2);
      const [first, second] = chart.units;
      const at = (i: number) => ({ x: first!.x + i * 250, y: first!.y });
      const takers = [first!.id, first!.id, second!.id, undefined];
      const shown = (): string[] =>
        (chart.markNames.children as Text[]).filter(({ visible }) => visible).map((n) => n.text);
      const reads = (...ids: number[]): string[] => {
        chart.selected.clear();
        for (const id of ids) chart.selected.add(id);
        chart.drawMissionMarks();
        return shown().sort();
      };
      world.chart.setMissionMarkers(
        view({
          objectives: [{ ...station(ObjectiveStatus.Pending), markerId: 'mark-3' }],
          markers: names.map((name, i) => ({
            ...ring,
            id: `mark-${i}`,
            name,
            ...at(i),
            ...(takers[i] === undefined ? {} : { taker: { unitId: takers[i]! } }),
          })),
        })
      );
      world.frame(2);
      const all = [...names].sort();
      assert.deepEqual(reads(), all, 'nobody in hand');
      assert.deepEqual(reads(first!.id), ['Fen Tessaly', 'Sera Tessaly', 'The middle']);
      assert.deepEqual(reads(second!.id), ['Ilar Orme', 'The middle']);
      assert.deepEqual(reads(first!.id, second!.id), all);
      const other = chart.units.find(({ id }) => id !== first!.id && id !== second!.id)!;
      assert.deepEqual(reads(other.id), all, 'a hull with no ring of its own');
    } finally {
      world.teardown();
    }
  });

  it('draws nothing for a marker the mission did not name', async () => {
    const { world, traced, names } = await charted((at) =>
      view({ objectives: [station(ObjectiveStatus.Pending)], markers: [ARCH(at, null)] })
    );
    try {
      assert.equal(traced.length, 0, 'an unnamed marker stays a camera jump');
      assert.deepEqual(names, []);
    } finally {
      world.teardown();
    }
  });

  // #1594: a tender row names the service lock as the place on its way to
  // the Concourse, and the chart draws both while the row is open.
  const LOCK = (at: { x: number; y: number }) => ({
    id: 'service-lock',
    label: 'The service lock. The only way north since the arch fell.',
    name: 'The service lock',
    x: at.x,
    y: at.y,
    radiusM: 250,
  });
  const tender = (status: ObjectiveStatus) => ({
    id: 'tender-one',
    text: 'Tender One is loaded.',
    status,
    markerId: 'arch',
    viaMarkerId: 'service-lock',
  });

  it('draws the place on a row’s way beside the row’s own', async () => {
    const { world, traced, names } = await charted((at) =>
      view({ objectives: [tender(ObjectiveStatus.Pending)], markers: [ARCH(at), LOCK(at)] })
    );
    try {
      assert.deepEqual(
        traced.map((ring) => ring.radiusM).sort(),
        [250, 350],
        'a ring for the destination and one for the way'
      );
      assert.deepEqual(names.sort(), ['The arch', 'The service lock']);
    } finally {
      world.teardown();
    }
  });

  it('draws every place a row is about at once, and none of them once it is met (#2596)', async () => {
    // Every bell rung, and each row left to turn is live. The chart rang one of five.
    const drawn = async (status: ObjectiveStatus) => {
      const row = { id: 'walk', text: 'Every bell.', status, markerId: 'arch' };
      const { world, names } = await charted((at) =>
        view({
          objectives: [{ ...row, alsoMarkerIds: ['service-lock'] }],
          markers: [ARCH(at), LOCK(at)],
        })
      );
      world.teardown();
      return names.sort();
    };
    assert.deepEqual(await drawn(ObjectiveStatus.Pending), ['The arch', 'The service lock']);
    assert.deepEqual(await drawn(ObjectiveStatus.Met), []);
  });

  it('rings the place a rule names for now while the rule is kept, and no place of a task met (#2616)', async () => {
    // §10.5: Intake's muster is KEPT until somebody is lost in it, and its ring is the warning.
    const drawn = async (form: ObjectiveForm | undefined, status: ObjectiveStatus) => {
      const row = { id: 'the-muster', text: 'Nine of twelve.', status, markerId: 'arch' };
      const { world, names } = await charted((at) =>
        view({
          objectives: [{ ...row, viaMarkerId: 'service-lock', ...(form && { form }) }],
          markers: [ARCH(at), LOCK(at)],
        })
      );
      world.teardown();
      return names.sort();
    };
    const { Met, Pending, Failed } = ObjectiveStatus;
    assert.deepEqual(await drawn(ObjectiveForm.Rule, Met), ['The service lock']);
    assert.deepEqual(await drawn(ObjectiveForm.Rule, Pending), ['The arch', 'The service lock']);
    assert.deepEqual(await drawn(ObjectiveForm.Rule, Failed), []);
    assert.deepEqual(await drawn(undefined, Met), []);
  });

  it('rings the place of a count taken at the close until then, however it stands (#2618)', async () => {
    // §10.5: The Dome's mouth reads OPEN at two of two for three minutes, and its ring is where the
    // two are to be when it is read.
    const drawn = async (status: ObjectiveStatus, form = ObjectiveForm.Close) => {
      const { world, names } = await charted((at) =>
        view({
          objectives: [
            {
              id: 'the-mouth',
              text: 'The mouth is attended.',
              form,
              status,
              markerId: 'arch',
            },
          ],
          markers: [ARCH(at)],
        })
      );
      world.teardown();
      return names;
    };
    assert.deepEqual(await drawn(ObjectiveStatus.Pending), ['The arch']);
    assert.deepEqual(await drawn(ObjectiveStatus.Met), ['The arch']);
    assert.deepEqual(await drawn(ObjectiveStatus.Failed), []);
    // And a record's, which is never done: Intake asks a hull to stay at the ascent (#2622).
    assert.deepEqual(await drawn(ObjectiveStatus.Met, ObjectiveForm.Record), ['The arch']);
  });

  // #1594: a loaded tender wears its escort radius, cyan while an escort is
  // inside it and magenta while the hold keeps it for want of one.
  async function eared(held: boolean) {
    // Only the strokes the ears pass makes: the ring layer carries every
    // other instrument too, and their cyan would answer for a missing ring.
    const strokes: number[] = [];
    const { world, traced } = await charted(() => view({}));
    const chart = world.chart as unknown as Chart & {
      ringLayer: Graphics;
      drawTenderEars(g: Graphics): void;
      drawnPosition(unit: OwnUnit): { x: number; y: number };
    };
    const hull = chart.units[0]!;
    const ears = chart.drawTenderEars.bind(chart);
    chart.drawTenderEars = (g) => {
      const stroke = g.stroke.bind(g);
      g.stroke = ((style: { color: number }) => {
        strokes.push(style.color);
        return stroke(style);
      }) as typeof g.stroke;
      try {
        ears(g);
      } finally {
        g.stroke = stroke;
      }
    };
    world.chart.setMissionMarkers(
      view({
        ears: { radiusM: 400, unitIds: [hull.id] },
        held: held ? [{ unitId: hull.id, reason: MovementHoldReason.Unescorted }] : [],
      })
    );
    world.frame(2);
    const rings = traced.filter((ring) => ring.radiusM === 400);
    return { world, rings, strokes, hull: chart.drawnPosition(hull) };
  }

  it('rings a tender with its ears, round where the hull is drawn', async () => {
    const { world, rings, strokes, hull } = await eared(false);
    try {
      assert.equal(rings.length > 0, true, 'a loaded tender wears its escort radius');
      assert.deepEqual({ x: rings[0]!.x, y: rings[0]!.y }, { x: hull.x, y: hull.y });
      assert.ok(strokes.includes(UI.accent), 'in cyan while an escort answers it');
      assert.ok(!strokes.includes(UI.glassStroke), 'and not in the asking magenta');
    } finally {
      world.teardown();
    }
  });

  it('turns the ears magenta while the tender is held for want of an escort', async () => {
    const { world, rings, strokes } = await eared(true);
    try {
      assert.ok(rings.length > 0, 'a held tender still wears its ears');
      assert.ok(strokes.includes(UI.glassStroke), 'in the magenta that asks');
    } finally {
      world.teardown();
    }
  });

  // #2476: Thin Water opens with ten rings overlapping, so the hull itself says
  // which tender is held, and the ring of the one in hand is the heavier line.
  async function column(
    held: (ids: number[]) => MissionView['held'],
    selected: (ids: number[]) => number[],
    count = 3
  ) {
    const { world } = await charted(() => view({}));
    const chart = world.chart as unknown as Chart & {
      selected: Set<number>;
      drawTenderEars(g: Graphics): void;
      unitSymbols: { acquire(id: number): Graphics };
    };
    const ids = chart.units.slice(0, count).map((unit) => unit.id);
    assert.equal(ids.length, count, 'the premise: own hulls enough to call tenders');
    const strokes: Array<{ width: number; color: number; alpha: number }> = [];
    const ears = chart.drawTenderEars.bind(chart);
    chart.drawTenderEars = (g) => {
      strokes.length = 0;
      const stroke = g.stroke.bind(g);
      g.stroke = ((style: (typeof strokes)[number]) => {
        strokes.push(style);
        return stroke(style);
      }) as typeof g.stroke;
      try {
        ears(g);
      } finally {
        g.stroke = stroke;
      }
    };
    chart.selected.clear();
    for (const id of selected(ids)) chart.selected.add(id);
    world.chart.setMissionMarkers(view({ ears: { radiusM: 450, unitIds: ids }, held: held(ids) }));
    // Every hull whose own symbol took a magenta fill this pass. Nothing else
    // about a hull is filled in it.
    const marked = new Set<number>();
    const acquire = chart.unitSymbols.acquire.bind(chart.unitSymbols);
    chart.unitSymbols.acquire = (id) => {
      const g = acquire(id);
      const fill = Object.getPrototypeOf(g).fill as Graphics['fill'];
      g.fill = function (this: Graphics, ...args: Parameters<Graphics['fill']>) {
        if ((args[0] as { color?: number }).color === UI.glassStroke) marked.add(id);
        return fill.apply(this, args);
      } as Graphics['fill'];
      return g;
    };
    world.frame(2);
    return { world, ids, strokes, marked: [...marked] };
  }
  const unescorted = (unitId: number) => ({ unitId, reason: MovementHoldReason.Unescorted });

  it('marks each tender held for want of an escort, on its hull, and no covered one', async () => {
    const { world, ids, marked } = await column(
      (all) => [unescorted(all[0]!), unescorted(all[2]!)],
      () => []
    );
    try {
      assert.deepEqual(marked.sort(), [ids[0], ids[2]].sort());
      // The mark is the hold's and goes with it.
      const drawn = await column(
        () => [],
        () => []
      );
      drawn.world.teardown();
      assert.deepEqual(drawn.marked, [], 'an escort in range takes the mark off');
    } finally {
      world.teardown();
    }
  });

  it('leaves a hull held by the clock unmarked, since no escort would free it', async () => {
    const { world, marked } = await column(
      (all) => [{ unitId: all[0]!, reason: MovementHoldReason.Unreleased }],
      () => []
    );
    try {
      assert.deepEqual(marked, []);
    } finally {
      world.teardown();
    }
  });

  it('draws the ring of the tender in hand heavier, last, and in the same ink', async () => {
    const { world, strokes } = await column(
      (all) => [unescorted(all[0]!), unescorted(all[1]!)],
      (all) => [all[0]!]
    );
    try {
      assert.equal(strokes.length, 3, 'every tender keeps its ring');
      const [a, b, last] = strokes as [
        (typeof strokes)[0],
        (typeof strokes)[0],
        (typeof strokes)[0],
      ];
      assert.ok(last.width > a.width && last.width > b.width, 'told by weight, without hue');
      assert.ok(last.alpha > a.alpha && last.alpha > b.alpha);
      assert.equal(last.color, UI.glassStroke, 'a held tender in hand still asks in magenta');
      assert.deepEqual(
        new Set([a.color, b.color]),
        new Set([UI.accent, UI.glassStroke]),
        'and the others keep their own answers'
      );
    } finally {
      world.teardown();
    }
  });

  it('tells Sorrowgate’s two tenders apart by the one in hand, and draws a pair alike', async () => {
    const widths: number[][] = [];
    for (const inHand of [1, 2]) {
      const { world, strokes } = await column(
        () => [],
        (all) => all.slice(0, inHand),
        2
      );
      widths.push(strokes.map((stroke) => stroke.width));
      world.teardown();
    }
    const [one, both] = widths as [number[], number[]];
    assert.equal(one.length, 2);
    assert.ok(one[1]! > one[0]!, 'the one in hand is the heavier');
    assert.equal(both.length, 2);
    assert.equal(both[0], both[1], 'with both in hand neither is');
    assert.equal(both[0], one[0], 'and they are drawn as they always were');
  });

  it('gives a mission’s only tender the heavier ring once it is in hand', async () => {
    const widths: number[] = [];
    for (const pick of [() => [], (all: number[]) => all]) {
      const { world, strokes } = await column(() => [], pick, 1);
      assert.equal(strokes.length, 1);
      widths.push(strokes[0]!.width);
      world.teardown();
    }
    assert.ok(widths[1]! > widths[0]!, 'Baffle has one, and it is still the one in hand');
  });

  it('draws every ring alike with no tender in hand, and with all of several', async () => {
    for (const pick of [() => [], (all: number[]) => all]) {
      const { world, strokes } = await column(() => [], pick);
      try {
        assert.equal(strokes.length, 3);
        assert.equal(new Set(strokes.map((s) => `${s.width} ${s.alpha}`)).size, 1);
      } finally {
        world.teardown();
      }
    }
  });

  it('takes the way off with the row', async () => {
    const { world, traced, names } = await charted((at) =>
      view({ objectives: [tender(ObjectiveStatus.Met)], markers: [ARCH(at), LOCK(at)] })
    );
    try {
      assert.equal(traced.length, 0, 'a met row has no way left to show');
      assert.deepEqual(names, []);
    } finally {
      world.teardown();
    }
  });
});

/**
 * Red warns you, cyan tells you — docs/hazards.md, "Readability" (#2489). A
 * storm was drawn in cyan, and its comment said it would not kill. What takes
 * hull is read from the simulation's own `DAMAGE_PER_S`, so a hazard given one,
 * or whose own goes to nothing, fails here until its ink is decided again.
 */
describe('a live hazard is red if it takes hull, and cyan if it does not (#2489)', () => {
  // Keyed by the numbers, so a fifth simulated hazard does not compile until it is here.
  const SIMULATED: Record<keyof typeof HAZARDS, HazardKind> = {
    ERUPTION: 'geothermal-eruption',
    STORM: 'resonance-storm',
    COLD_SHOCK: 'cold-shock',
    KELP: 'kelp-entanglement',
  };
  const PHASES = [
    HazardPhase.Dormant,
    HazardPhase.Warning,
    HazardPhase.Active,
    HazardPhase.Decay,
  ] as const;

  it('in every phase, and in every line and fill of it', async () => {
    const world = await boot();
    try {
      const chart = world.chart as unknown as { drawHazards(g: Graphics): void };
      const inks: number[] = [];
      const drawHazards = chart.drawHazards.bind(chart);
      chart.drawHazards = (g) => {
        // Only what this pass draws: the layer carries the rest of the chart too.
        inks.length = 0;
        const { stroke, fill } = g;
        const noting = (draw: typeof g.stroke | typeof g.fill) =>
          ((style: { color: number }) => {
            inks.push(style.color);
            return (draw as (style: object) => Graphics).call(g, style);
          }) as never;
        g.stroke = noting(stroke);
        g.fill = noting(fill);
        try {
          drawHazards(g);
        } finally {
          g.stroke = stroke;
          g.fill = fill;
        }
      };
      const snapshot = cannedSnapshot();
      const { x, y } = snapshot.units[0]!;
      let tick = 1000;
      for (const key of Object.keys(SIMULATED) as (keyof typeof HAZARDS)[]) {
        const kind = SIMULATED[key];
        const numbers: object = HAZARDS[key];
        const hullPerS = 'DAMAGE_PER_S' in numbers ? Number(numbers.DAMAGE_PER_S) : 0;
        const ink = hullPerS > 0 ? UI.threat : UI.accent;
        for (const phase of PHASES) {
          tick += 12;
          world.chart.applySnapshot({
            ...cannedSnapshot(tick),
            hazards: [{ id: tick, kind, x, y, radiusM: 400, phase, progress: 0.5, remainingS: 5 }],
          });
          world.frame(2);
          const at = `${kind}, ${HazardPhase[phase]}`;
          assert.ok(inks.length > 0, `the premise: ${at} is drawn`);
          assert.deepEqual([...new Set(inks)], [ink], at);
        }
      }
    } finally {
      world.teardown();
    }
  });
});

/**
 * Where a marker's name stands — docs/ui-ux.md §10.5's placement rule (#1662).
 * Each case is one the rule was written for, driven through the real draw
 * pass on the canned match at 1280 × 720, and checked against the ring as this
 * file projects it rather than as the renderer recorded it.
 */
describe("where a marker's name stands (#1662)", () => {
  // One instant per test. The rule reads the clock three ways — the camera's
  // sway, how long a name holds its place, and when a track's mark has
  // arrived — and the cases here are drawn frame by frame at the runner's pace,
  // so a slow runner moved the answer: a name held, or a mark arrived, that a
  // fast one never saw. Pinned, every case draws one instant; the two arrival
  // cases still age their marks against it.
  let clock: ReturnType<typeof mock.method> | undefined;
  beforeEach(() => {
    const now = performance.now();
    clock = mock.method(performance, 'now', () => now);
  });
  afterEach(() => clock?.mock.restore());
  type Chart = {
    units: OwnUnit[];
    markNames: Container;
    markBoxesTried: number;
    markHolds: Map<string, { mode: number; at: number }>;
    tracked: Map<number, { firstSeenMs: number }>;
    drawnPosition(unit: OwnUnit): { x: number; y: number; depth: number };
    hullDrawScale(): number;
  };
  type Box = { x0: number; y0: number; x1: number; y1: number };
  type Mark = { id: string; name: string; x: number; y: number; radiusM: number };
  type Segment = [number, number, number, number];
  type World = Booted;

  /** The water at UI scale `s`: right of the ribbon's column, between the strip and the hint line. */
  const waterAt = (s = 1): Box => ({
    x0: RIBBON_UNITS * s,
    y0: TOP_BAR_HEIGHT * s,
    x1: 1280,
    y1: 720 - (CONSOLE_HEIGHT + HINT_LINE_HEIGHT) * s,
  });
  const WATER = waterAt();
  /** How far outside its ring a name stands. */
  const GAP = 4;
  /** The head-of-water placement's index (`MARK_HEAD`), as `markHolds` records it. */
  const HEAD = 1;

  const missionOf = (marks: Mark[]): MissionView => ({
    missionId: 'sorrowgate',
    tick: 0,
    objectives: marks.map((mark) => ({
      id: `row-${mark.id}`,
      text: 'Hold there.',
      status: ObjectiveStatus.Pending,
      markerId: mark.id,
    })),
    markers: marks.map((mark) => ({ ...mark, label: `${mark.name}.` })),
    locks: [],
    held: [],
    sigBudget: 20,
    debtS: 0,
  });

  /** The canned match with these markers' rows open, the camera framed, then drawn. */
  async function placed(
    marks: Mark[],
    frame: (world: World) => void,
    before?: (world: World) => void
  ): Promise<World> {
    const world = await boot();
    before?.(world);
    world.frame(2);
    world.chart.setMissionMarkers(missionOf(marks));
    frame(world);
    world.frame(2);
    return world;
  }

  const chartOf = (world: World) => world.chart as unknown as Chart;

  /** Every name on the chart, as the box it is drawn in: anchored at the foot's centre. */
  const nameBoxes = (world: World): Array<Box & { text: string }> =>
    (chartOf(world).markNames.children as Text[])
      .filter((name) => name.visible)
      .map((name) => ({
        text: name.text,
        x0: name.x - name.width / 2,
        y0: name.y - name.height,
        x1: name.x + name.width / 2,
        y1: name.y,
      }));

  /**
   * A ring as the chart draws it: 48 segments on the seabed, cut at the rim,
   * each kept where both ends are in front of the eye.
   */
  function ringOf(world: World, mark: Mark): Segment[] {
    const bounds = world.conn.inkBounds();
    const span: [number, number] = [0, 0];
    const segments: Segment[] = [];
    for (let i = 1; i <= 48; i++) {
      const a = ((i - 1) / 48) * Math.PI * 2;
      const b = (i / 48) * Math.PI * 2;
      let ax = mark.x + Math.cos(a) * mark.radiusM;
      let ay = mark.y + Math.sin(a) * mark.radiusM;
      let bx = mark.x + Math.cos(b) * mark.radiusM;
      let by = mark.y + Math.sin(b) * mark.radiusM;
      if (bounds !== null) {
        if (!clipSegment(bounds, ax, ay, bx, by, span)) continue;
        [ax, ay, bx, by] = [
          ax + (bx - ax) * span[0],
          ay + (by - ay) * span[0],
          ax + (bx - ax) * span[1],
          ay + (by - ay) * span[1],
        ];
      }
      const p = world.conn.projectPoint(ax, ay, null);
      const q = world.conn.projectPoint(bx, by, null);
      if (p.visible && q.visible) segments.push([p.x, p.y, q.x, q.y]);
    }
    return segments;
  }

  /** The highest point of a drawn ring on the screen. */
  const highest = (ring: Segment[]): { x: number; y: number } =>
    ring
      .flatMap(([ax, ay, bx, by]) => [
        { x: ax, y: ay },
        { x: bx, y: by },
      ])
      .reduce((top, p) => (p.y < top.y ? p : top));

  /**
   * Whether a box is centred over a point. Within 3 px: a name over a vertex
   * stands off the segment that ends there, and the terrain tilts it.
   */
  const centredOver = (box: Box, p: { x: number; y: number }): boolean =>
    Math.abs((box.x0 + box.x1) / 2 - p.x) <= 3;
  /** Whether any of a drawn ring is on the canvas. */
  const onCanvas = (ring: Segment[]): boolean =>
    ring.some(([ax, ay, bx, by]) =>
      clipSegment({ x: 0, y: 0, widthM: 1280, heightM: 720 }, ax, ay, bx, by, [0, 0])
    );
  const crosses = (box: Box, ring: Segment[]): boolean => {
    const rect = { x: box.x0, y: box.y0, widthM: box.x1 - box.x0, heightM: box.y1 - box.y0 };
    return ring.some(([ax, ay, bx, by]) => clipSegment(rect, ax, ay, bx, by, [0, 0]));
  };

  /** Whether a screen point lies inside the ring's whole outline; null when some of it is behind the eye. */
  function insideRing(world: World, mark: Mark, px: number, py: number): boolean | null {
    const outline: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const p = world.conn.projectPoint(
        mark.x + Math.cos(a) * mark.radiusM,
        mark.y + Math.sin(a) * mark.radiusM,
        null
      );
      if (!p.visible) return null;
      outline.push({ x: p.x, y: p.y });
    }
    let inside = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const a = outline[i]!;
      const b = outline[j]!;
      if (a.y > py !== b.y > py && px < ((b.x - a.x) * (py - a.y)) / (b.y - a.y) + a.x) {
        inside = !inside;
      }
    }
    return inside;
  }

  /** Within the water, give or take the pixel the name's position is rounded by. */
  const inWater = (box: Box, water = WATER): boolean =>
    box.x0 >= water.x0 - 1 &&
    box.y0 >= water.y0 - 1 &&
    box.x1 <= water.x1 + 1 &&
    box.y1 <= water.y1 + 1;
  const meets = (a: Box, b: Box): boolean =>
    a.x1 > b.x0 && a.x0 < b.x1 && a.y1 > b.y0 && a.y0 < b.y1;
  /** The box the rule before #1662 drew a name in: centred, 4 px over a point. */
  const over = (p: { x: number; y: number }, like: Box): Box => {
    const w = like.x1 - like.x0;
    const h = like.y1 - like.y0;
    return { x0: p.x - w / 2, y0: p.y - GAP - h, x1: p.x + w / 2, y1: p.y - GAP };
  };

  /** The rule's three promises for every name drawn: on the water, off its own line, out of its ring. */
  function holdsTheRule(world: World, mark: Mark, box: Box, water = WATER): void {
    const where = `${mark.id} at ${JSON.stringify(world.conn.frame)}`;
    assert.ok(inWater(box, water), `${where}: the name left the water, ${JSON.stringify(box)}`);
    assert.ok(!crosses(box, ringOf(world, mark)), `${where}: the name crosses its own ring`);
    if (chartOf(world).markHolds.get(mark.id)?.mode === HEAD) return;
    const inside = insideRing(world, mark, (box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2);
    assert.notEqual(inside, true, `${where}: the name stands inside its ring`);
  }

  const QUIET: Mark = { id: 'arch', name: 'The arch', x: 1000, y: 3000, radiusM: 350 };

  /**
   * A committed model, parsed as the loader would. The runner's manifest is
   * empty, so a test hands one to its handle itself (inkOcclusion.test.ts).
   * These two carry no image for the loader to decode.
   */
  async function parsedModel(slug: string) {
    const bytes = readFileSync(
      new URL(`../../../docs/concept-art/models/${slug}.glb`, import.meta.url)
    );
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    return (await new GLTFLoader().parseAsync(buffer, '')).scene;
  }

  it('stands straight over the top of a ring with nothing on it, at the first box tried', async () => {
    const world = await placed([QUIET], (w) => w.chart.focusOn(QUIET.x, QUIET.y));
    try {
      const [box] = nameBoxes(world);
      assert.ok(box !== undefined, 'the name is drawn');
      const top = highest(ringOf(world, QUIET));
      assert.ok(centredOver(box, top), 'centred over the top');
      assert.ok(Math.abs(box.y1 - (top.y - GAP)) <= 1, `${GAP} px over it`);
      assert.equal(chartOf(world).markBoxesTried, 1, 'and nothing was in the way');
      holdsTheRule(world, QUIET, box);
    } finally {
      world.teardown();
    }
  });

  it('steps along the ring off an own hull standing on its top, collar and all', async () => {
    // The Corvette at (800, 900) stands on this ring's top.
    const mark: Mark = { ...QUIET, x: 800, y: 1250 };
    const world = await placed([mark], (w) => w.chart.focusOn(mark.x, mark.y));
    try {
      const chart = chartOf(world);
      const hull = chart.units.find((unit) => unit.id === 11)!;
      const at = chart.drawnPosition(hull);
      const p = world.conn.projectPoint(at.x, at.y, at.depth);
      const collar =
        collarRadius((HULL_LENGTH_M[hull.kind] / 2) * chart.hullDrawScale(), SELECTION_GAP_M.HULL) *
        p.pxPerM;
      const onCollar = (box: Box): boolean =>
        Math.hypot(
          Math.max(box.x0 - p.x, 0, p.x - box.x1),
          Math.max(box.y0 - p.y, 0, p.y - box.y1)
        ) < collar;
      const [box] = nameBoxes(world);
      assert.ok(box !== undefined, 'the name is drawn');
      assert.ok(onCollar(over(highest(ringOf(world, mark)), box)), 'the premise: the top is taken');
      assert.ok(!onCollar(box), 'the name sits on the hull it is drawn round');
      holdsTheRule(world, mark, box);
    } finally {
      world.teardown();
    }
  });

  it("keeps off a structure's model", async () => {
    const template = buildTemplate(await parsedModel('bastion-bathyarch'), {
      structure: StructureKind.Bastion,
      faction: Faction.Bathyarch,
    });
    // The Bastion at (600, 600) stands over this ring's top: the frame
    // `chord-standing-wave.jpg` caught, where it swallowed "The Fifth".
    const mark: Mark = { ...QUIET, x: 600, y: 950 };
    const world = await placed(
      [mark],
      (w) => w.chart.focusOn(mark.x, mark.y),
      (w) => {
        // The runner's model manifest is empty, so the model is handed to its
        // handle as the loader would, as inkOcclusion.test.ts does.
        const handles = (w.conn as unknown as { structureHandles: Map<number, unknown> })
          .structureHandles;
        const handle = handles.get(21) as { model: unknown; modelKey: string };
        handle.model = instantiate(template);
        handle.modelKey = 'test';
        w.conn.applySnapshot(cannedSnapshot());
      }
    );
    try {
      const [box] = nameBoxes(world);
      assert.ok(box !== undefined, 'the name is drawn');
      const old = over(highest(ringOf(world, mark)), box);
      assert.ok(
        world.conn.inkCrossesHulls(old.x0, old.y0, old.x1, old.y1, new Set()),
        'the premise'
      );
      assert.ok(
        !world.conn.inkCrossesHulls(box.x0, box.y0, box.x1, box.y1, new Set()),
        'on the model'
      );
      holdsTheRule(world, mark, box);
    } finally {
      world.teardown();
    }
  });

  it('throws a searchlight from a loud own hull, and none on Silent Running (#1836)', async () => {
    // docs/art-direction.md, "An own hull's searchlight", and limit 5: "A
    // hull on Silent Running does not floodlight the seabed." Counted here as
    // beams and draws; the pixels are docs/screenshots/issue-1836.
    // The template an own hull is drawn from: it alone holds where the
    // model's lamps stand, and a beam starts at one (#2177).
    const template = buildTemplate(
      await parsedModel('corvette-pelagia'),
      { unit: UnitKind.Corvette, faction: Faction.Pelagia },
      'standard',
      undefined,
      true
    );
    const world = await boot();
    try {
      const probes = (
        globalThis as unknown as {
          window: {
            __perspectiveProbe: () => {
              passes: string[];
              high: { searchlights: number; beamMotes: number; castBytes: number };
            };
          };
        }
      ).window;
      const beams = () => probes.__perspectiveProbe().high.searchlights;
      // The fine snow a beam shows (#1855; "Snow in a beam"): a cell a beam.
      const motes = () => probes.__perspectiveProbe().high.beamMotes;
      // What stands in a beam is drawn first, a pass a beam (#1928;
      // searchlightCast.ts), so the world pass follows as many passes as the
      // frame throws beams.
      const worldDraws = () => world.gl.frameDraws[beams()]!.length;
      // The runner's model manifest is empty, so the canned Corvette's model
      // is handed to its handle as the loader would. It rests at SIG 48; the
      // canned Light Scout has no model and rests at 12.
      const apply = (sig: number, silentRunning: boolean) => {
        const handles = (world.conn as unknown as { unitHandles: Map<number, unknown> })
          .unitHandles;
        const handle = handles.get(11) as { model: unknown; modelKey: string };
        if (handle.model === null) {
          handle.model = instantiate(template);
          handle.modelKey = 'test';
        }
        const snapshot = cannedSnapshot();
        Object.assign(snapshot.units[0]!, { sig, silentRunning });
        world.conn.applySnapshot(snapshot);
        world.frame(3);
      };
      apply(48, false);
      // Every class throws one beam (#2186; docs/asset-prompts-3d.md,
      // "Searchlights a hull class throws"), though the Commune's Corvette
      // draws a mast lamp too ("The lamp each beam starts at").
      assert.equal(beams(), 1, 'the loud Corvette throws one beam');
      // The beam's lamp first draws what stands in its cone: the cladding of
      // the own models, a pass a beam, into the target of the casters.
      assert.deepEqual(probes.__perspectiveProbe().passes.slice(0, 2), ['high-cast', 'high-world']);
      // This fixture's model is handed to its handle and is in no batch, so
      // a lamp here sees nothing: none of the ground, the props or the marks
      // (searchlightCast.test.ts holds what a batch's cladding draws).
      assert.equal(world.gl.frameDraws[0]!.length, 0, 'a lamp sees no part of the world');
      assert.notEqual(world.gl.frameTargets[0], world.gl.frameTargets[1]);
      assert.ok(probes.__perspectiveProbe().high.castBytes > 0);
      // The cones have no pass of their own: one more instanced draw, into
      // the scatter pass's target and over the sources' volumes.
      assert.ok(probes.__perspectiveProbe().passes.includes('high-scatter'));
      const lit = world.gl.frameDraws.length;
      assert.equal(world.gl.frameDraws[3]!.length, 1, 'every beam is one instanced draw');
      assert.equal(world.gl.frameTargets[3], world.gl.frameTargets[2], 'into the one target');
      // Its snow is one more draw of the world pass, and no pass.
      assert.equal(motes(), HIGH_GRAPHICS.MOTES.COUNT, 'the beam shows a cell of the snow');
      const litWorld = worldDraws();

      apply(5, true);
      assert.equal(beams(), 0, 'and none on Silent Running');
      assert.equal(
        world.gl.frameDraws.length,
        lit - 2,
        'the sources alone again, and no lamp looks'
      );
      assert.equal(probes.__perspectiveProbe().passes[0], 'high-world');
      assert.equal(motes(), 0, 'a silent hull shows no snow');
      assert.equal(worldDraws(), litWorld - 1, "the world pass without the snow's draw");
    } finally {
      world.teardown();
    }
  });

  it("draws a hull into its own beam's map, and measures the lamp's housing as the hull is drawn (#2185)", async () => {
    // docs/art-direction.md, "A hull stands in its own beam": the casters' pass
    // "draws the thrower as it draws any model in the cone", and plate within
    // `LAMPS.FITTING_M` of the lamp, "at the scale the hull is drawn", is its housing.
    const template = buildTemplate(
      await parsedModel('corvette-pelagia'),
      { unit: UnitKind.Corvette, faction: Faction.Pelagia },
      'standard',
      undefined,
      true
    );
    const world = await boot();
    try {
      const view = window as unknown as {
        __perspectiveProbe: () => { passes: string[] };
        __perspectiveSearchlights: () => { lights: { caster: number; fittingM: number }[] };
      };
      const { unitHandles, models } = world.conn as unknown as {
        unitHandles: Map<number, { model: unknown; modelKey: string }>;
        models: RosterBatches;
      };
      // The one model in a batch, so whatever a lamp draws is the thrower.
      const model = instantiate(template);
      Object.assign(unitHandles.get(11)!, { model, modelKey: 'test' });
      models.attach(model);
      const beamAt = (dollyM: number) => {
        const snapshot = cannedSnapshot();
        const { x, y } = Object.assign(snapshot.units[0]!, { sig: 48, silentRunning: false });
        world.conn.focusWorld(x, y, dollyM);
        world.conn.applySnapshot(snapshot);
        world.frame(3);
        const { lights } = view.__perspectiveSearchlights();
        assert.equal(lights.length, 1, 'the premise: the Corvette alone throws');
        assert.equal(lights[0]!.caster, model.caster, 'and the beam knows its hull');
        assert.equal(view.__perspectiveProbe().passes[0], 'high-cast');
        assert.ok(world.gl.frameDraws[0]!.length > 0, "its cladding is in its own beam's map");
        const drawn = model.root.scale.x / model.baseScale;
        assert.ok(
          Math.abs(lights[0]!.fittingM - HIGH_GRAPHICS.LAMPS.FITTING_M * drawn) < 1e-9,
          `the housing is ${HIGH_GRAPHICS.LAMPS.FITTING_M} m of the hull as drawn`
        );
        return drawn;
      };
      assert.notEqual(beamAt(400), beamAt(6000), 'the premise: the dolly redraws the hull larger');
    } finally {
      world.teardown();
    }
  });

  it('asks ahead for every program a beam draws a hull and a prop with, and for no other (#2456)', async () => {
    // A program first asked for in the draw links there, and holds the page.
    const template = buildTemplate(
      await parsedModel('corvette-pelagia'),
      { unit: UnitKind.Corvette, faction: Faction.Pelagia },
      'standard',
      undefined,
      true
    );
    // One prop that sways and one that does not: they cast in two materials.
    const slugs = ['env-kelp-stand', 'env-open-boulder'];
    for (const slug of slugs) {
      const { footprintM, swayM, ...spec } = ENVIRONMENT_PROPS.find((p) => p.slug === slug)!;
      const lit = templateLighting(spec);
      const prop = buildPropTemplate(await parsedModel(slug), footprintM, swayM, 'standard', lit);
      primeEnvTemplate(slug, prop, 'standard', lit);
    }
    const world = await boot();
    try {
      const { gl, conn } = world;
      const { unitHandles, models, environment } = conn as unknown as {
        unitHandles: Map<number, { model: unknown; modelKey: string }>;
        models: RosterBatches;
        environment: EnvironmentLayer;
      };
      /**
       * What three keys a program by, of all that differs between the passes: the
       * material, the mesh it is on, the scene's fog, the lights the camera's
       * layers see, and whether it draws into a target.
       */
      const keys = (
        objects: readonly Object3D[],
        scene: Scene,
        camera: Camera,
        worn: (material: Material) => Material = (material) => material
      ): string[] =>
        objects.flatMap((object) => {
          const { material, geometry } = object as Mesh;
          const { instanceColor, isInstancedMesh = false } = object as InstancedMesh;
          return [material].flat().map((own) => {
            const { uuid, name, type } = worn(own);
            const normals = geometry.hasAttribute('normal');
            const target = gl.getRenderTarget() !== null;
            const mesh = `${isInstancedMesh} ${(instanceColor ?? null) !== null} ${normals}`;
            return `${name || type} ${uuid} ${mesh} ${scene.uuid} ${camera.layers.mask} ${target}`;
          });
        });
      const asked = new Set<string>();
      const askedOfStands: number[] = [];
      const drawn = new Set<string>();
      const compile = gl.compile.bind(gl);
      gl.compile = (scene, camera, targetScene) => {
        const meshes: Object3D[] = [];
        scene.traverse((object) => void ((object as Mesh).material && meshes.push(object)));
        for (const key of keys(meshes, targetScene ?? scene, camera!)) asked.add(key);
        const { children } = environment.casters.group;
        if (meshes.some((mesh) => children.includes(mesh))) askedOfStands.push(camera!.layers.mask);
        return compile(scene, camera, targetScene);
      };
      const render = gl.render.bind(gl);
      gl.render = (scene, camera) => {
        render(scene, camera);
        if (camera.layers.mask !== 1 << CAST_LAYER) return;
        const { overrideMaterial } = scene;
        const worn = (own: Material) =>
          own.allowOverride && overrideMaterial !== null ? overrideMaterial : own;
        for (const key of keys(gl.frameDraws.at(-1)!, scene, camera, worn)) drawn.add(key);
      };
      gl.extensionNames.add('KHR_parallel_shader_compile');

      const model = instantiate(template);
      Object.assign(unitHandles.get(11)!, { model, modelKey: 'test' });
      models.attach(model);
      const apply = (sig: number) => {
        const snapshot = cannedSnapshot();
        Object.assign(snapshot.units[0]!, { sig, silentRunning: false });
        conn.applySnapshot(snapshot);
        gl.finishLinking();
        world.frame(3);
      };
      // Props all round the hull, near and far, so its beam lies on some wherever it looks.
      const { x, y } = cannedSnapshot().units[0]!;
      const placements = slugs.flatMap((slug, s) =>
        Array.from({ length: 96 }, (_, i) => {
          const angle = ((i + s / 2) / 24) * 2 * Math.PI;
          const off = 120 * (1 + Math.floor(i / 24));
          const at = { xM: x + off * Math.cos(angle), yM: y + off * Math.sin(angle) };
          return { slug, ...at, yawRad: 0, scale: 2, cellIndex: i };
        })
      );
      const rebuild = environment.rebuild.bind(environment);
      environment.rebuild = (terrain, groundY) => rebuild(terrain, groundY, placements);
      // The ground standing is kept, so one cell far from the hull is another depth.
      const terrain = cannedTerrain();
      terrain.floor[terrain.floor.length - 1]! += 1;
      conn.setTerrain(terrain);
      // Quiet first, so everything is asked for with no beam on anything.
      apply(5);
      assert.equal(searchlightCount(), 0, 'the premise: no beam yet');
      assert.equal(drawn.size, 0);
      const before = asked.size;

      apply(48);
      assert.equal(searchlightCount(), 1, 'the premise: a beam');
      const casters = environment.casters.group.children as InstancedMesh[];
      const lit = new Set(casters.filter((mesh) => mesh.visible).map((mesh) => mesh.material));
      assert.equal(lit.size, 2, 'the premise: it lies on both kinds of prop');
      assert.ok(drawn.size >= 3, 'the premise: and on its own hull');
      assert.deepEqual(
        [...drawn].filter((key) => !asked.has(key)),
        [],
        'drawn, and never asked for'
      );
      assert.equal(asked.size, before, 'and the beam asks for nothing');

      // Nor is a caster asked for where no pass draws it: only a lamp sees one. The
      // next contact's ask is the same, though a beam has lain on them.
      (conn as unknown as { precompile(): void }).precompile();
      assert.equal(asked.size, before, 'and the next ask adds none');
      assert.ok(askedOfStands.length > 0);
      assert.deepEqual([...new Set(askedOfStands)], [1 << CAST_LAYER]);
      const lamps = gl.compileAsks.filter((ask) => ask.layers === 1 << CAST_LAYER);
      assert.ok(lamps.length > 0);
      for (const { scene, target } of lamps) {
        assert.equal(scene, gl.lastScene, 'for the scene a lamp draws, by its fog');
        assert.ok(target, 'and into a target, as it draws');
      }
    } finally {
      world.teardown();
      resetEnvironmentModels();
    }
  });

  it('lights only a commissioned own fixture (#1929)', async () => {
    const raw = await parsedModel('bastion-bathyarch');
    const key = { structure: StructureKind.Bastion, faction: Faction.Bathyarch };
    const world = await boot();
    try {
      const probes = window as unknown as {
        __perspectiveProbe: () => { high: { searchlights: number } };
        __perspectiveSearchlights: () => {
          lights: { structure?: number; x: number; y: number; z: number }[];
        };
      };
      type Handles = Map<
        number,
        { model: ReturnType<typeof instantiate> | null; modelKey: string }
      >;
      const { structureHandles, trackHandles } = world.conn as unknown as {
        structureHandles: Handles;
        trackHandles: Handles;
      };
      const snapshot = cannedSnapshot();
      const enemy = snapshot.contacts.find((c) => c.structure !== undefined)!;
      const enemyKey = { structure: StructureKind.Bastion, faction: Faction.Pelagia };
      Object.assign(enemy, { tier: ResolutionTier.Track, ...enemyKey });
      const draw = () => {
        enemy.tick = ++snapshot.tick;
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(3);
        return probes.__perspectiveProbe().high.searchlights;
      };
      assert.equal(draw(), 0, 'loading sprites have no fixture');
      const building = snapshot.structures[0]!;
      const model = instantiate(buildTemplate(raw, key, 'standard', undefined, true));
      // A track's template has no lamp seat. Give this one an own model's to
      // prove that model eligibility alone cannot light a contact.
      const trackModel = instantiate(
        buildTemplate(await parsedModel('bastion-pelagia'), enemyKey, 'standard', undefined, true)
      );
      assert.ok(trackModel.template.structureLamp);
      Object.assign(trackHandles.get(enemy.id)!, {
        model: trackModel,
        modelKey: 'test',
      });
      Object.assign(structureHandles.get(building.id)!, { model, modelKey: 'test' });
      assert.equal(draw(), 1);
      const [beam] = probes.__perspectiveSearchlights().lights;
      assert.equal(beam!.structure, building.id);
      assert.deepEqual(
        [beam!.x, beam!.y, beam!.z],
        model.root.localToWorld(model.template.structureLamp!.clone()).toArray()
      );
      building.buildProgress = 0.9;
      assert.equal(draw(), 0, 'neither the loud scaffold nor the modelled track throws');
      building.buildProgress = 1;
      assert.equal(draw(), 1);
      world.conn.clearTerrain();
      world.frame(1);
      assert.equal(searchlightCount(), 0, 'and a ground let go leaves no beam behind');
    } finally {
      world.teardown();
    }
  });

  const WIDE: Mark = { id: 'rest', name: 'The Rest', x: 2000, y: 2000, radiusM: 1900 };

  it('names a ring wider than the view beside where it comes in', async () => {
    const world = await placed([WIDE], (w) => w.conn.focusWorld(2000, 1200, 2600));
    try {
      const [box] = nameBoxes(world);
      assert.ok(box !== undefined, 'a ring on the water went unnamed');
      const top = over(highest(ringOf(world, WIDE)), box);
      assert.ok(!inWater(top), 'the premise: there is no room over its top');
      holdsTheRule(world, WIDE, box);
    } finally {
      world.teardown();
    }
  });

  it('keeps out from under the floating panels', async () => {
    const world = await placed([WIDE], (w) => w.conn.focusWorld(2000, 2000, 2600));
    try {
      // The orders panel and the contact log at 1280 wide (App.css).
      const panels = [
        { x: 67, y: 60, width: 340, height: 300 },
        { x: 930, y: 60, width: 340, height: 216 },
      ];
      const under = (box: Box): boolean =>
        panels.some((r) => meets(box, { x0: r.x, y0: r.y, x1: r.x + r.width, y1: r.y + r.height }));
      const [bare] = nameBoxes(world);
      assert.ok(bare !== undefined && under(bare), 'the premise: the ring comes in under a panel');
      world.chart.setPanelRects(panels);
      world.frame(2);
      const [box] = nameBoxes(world);
      assert.ok(box !== undefined, 'the name went with the panels');
      assert.ok(!under(box), 'the name is under a panel');
      holdsTheRule(world, WIDE, box);
    } finally {
      world.teardown();
    }
  });

  it('keeps out from under MENU, which stands on the water (docs/ui-ux.md §12.5)', async () => {
    // Held still: the sway would move the ring under MENU's edge as it pleased.
    const world = await placed(
      [QUIET],
      (w) => w.conn.focusWorld(2000, 2000, 2600),
      (w) => w.conn.setReducedMotion(true)
    );
    try {
      const menu = menuBox(1280, 720);
      const under: Box = { x0: menu.x, y0: menu.y, x1: menu.x + menu.w, y1: menu.y + menu.h };
      // A ring whose top the frame puts under MENU's capsule, wide enough to run
      // out from under it to the left while it is still on the water.
      const within = { x: menu.x + menu.w / 2, y: menu.y + 14 };
      const off = (mark: Mark): number => {
        const ring = ringOf(world, mark);
        if (ring.length === 0) return Infinity;
        const top = highest(ring);
        return Math.hypot(top.x - within.x, top.y - within.y);
      };
      let mark: Mark = { ...QUIET, radiusM: 700 };
      for (let x = 1000; x <= 4000; x += 40) {
        for (let y = 1000; y <= 4000; y += 40) {
          const each = { ...mark, x, y };
          if (off(each) < off(mark)) mark = each;
        }
      }
      world.chart.setMissionMarkers(missionOf([mark]));
      world.frame(2);
      const [box] = nameBoxes(world);
      assert.ok(box !== undefined, 'the name is drawn');
      assert.ok(meets(over(highest(ringOf(world, mark)), box), under), 'the premise: over the top');
      assert.ok(!meets(box, under), `the name is under MENU, ${JSON.stringify(box)}`);
      holdsTheRule(world, mark, box);
    } finally {
      world.teardown();
    }
  });

  it('names the ring a view stands inside at the head of the water', async () => {
    const world = await placed([WIDE], (w) => w.conn.focusWorld(2000, 2000, 250));
    try {
      assert.ok(!onCanvas(ringOf(world, WIDE)), 'the premise: none of the ring is in view');
      const [box] = nameBoxes(world);
      assert.ok(box !== undefined, 'the name is drawn');
      assert.ok(Math.abs(box.y0 - (WATER.y0 + GAP)) <= 1, 'at the head of the water');
      assert.ok(
        Math.abs((box.x0 + box.x1) / 2 - (WATER.x0 + WATER.x1) / 2) <= 1,
        'and centred on it'
      );
      holdsTheRule(world, WIDE, box);
    } finally {
      world.teardown();
    }
  });

  it('draws no name for a ring off the water with the view outside it', async () => {
    const far: Mark = { ...QUIET, x: 3500, y: 3500, radiusM: 200 };
    const world = await placed([far], (w) => w.conn.focusWorld(500, 500, 1500));
    try {
      // In front of the eye, so the compass rule drew its name off the canvas.
      const ring = ringOf(world, far);
      assert.ok(ring.length > 0, 'the premise: the ring is in front of the eye');
      assert.ok(!onCanvas(ring), 'the premise: and off the canvas');
      assert.deepEqual(nameBoxes(world), []);
    } finally {
      world.teardown();
    }
  });

  it('names a ring seen from outside on the outside of its near side', async () => {
    const lane: Mark = { id: 'lane', name: 'The shelf lane', x: 2000, y: 1500, radiusM: 1000 };
    const world = await placed([lane], (w) => w.conn.focusWorld(2000, 3200, 2600));
    try {
      assert.ok(highest(ringOf(world, lane)).y < WATER.y0, 'the premise: its top is off the water');
      const [box] = nameBoxes(world);
      assert.ok(box !== undefined, 'a ring on the water went unnamed');
      holdsTheRule(world, lane, box);
    } finally {
      world.teardown();
    }
  });

  it('names a ring the rim cuts over the line where it meets the rim', async () => {
    const rim: Mark = { ...QUIET, x: 2000, y: 250, radiusM: 500 };
    const world = await placed([rim], (w) => w.chart.focusOn(rim.x, rim.y));
    try {
      const ring = ringOf(world, rim);
      const [box] = nameBoxes(world);
      assert.ok(box !== undefined, 'the name is drawn');
      // Its north point is past the rim, so the compass rule stood the name
      // on the west point, astride the line.
      const west = world.conn.projectPoint(rim.x - rim.radiusM, rim.y, null);
      assert.ok(crosses(over(west, box), ring), 'the premise');
      // The ring meets the rim at 210° and 330°; the name stands over one.
      const cuts = [210, 330].map((deg) =>
        world.conn.projectPoint(rim.x + Math.cos((deg * Math.PI) / 180) * rim.radiusM, 0, null)
      );
      // Off the line by the gap along its normal, which on a shoulder leaves
      // the box's foot up to a name's height above the cut.
      const near = cuts.some(
        (p) =>
          box.y1 <= p.y &&
          Math.hypot(Math.max(box.x0 - p.x, 0, p.x - box.x1), p.y - box.y1) <=
            GAP + (box.y1 - box.y0) + 2
      );
      assert.ok(near, `the name is not over the rim cut, ${JSON.stringify(box)}`);
      holdsTheRule(world, rim, box);
    } finally {
      world.teardown();
    }
  });

  it("keeps a later marker's name off an earlier one's, and off both rings", async () => {
    const chord: Mark = { id: 'chord', name: 'The Chord', x: 2000, y: 2000, radiusM: 500 };
    const mouth: Mark = { id: 'mouth', name: 'The mouth', x: 2000, y: 2100, radiusM: 600 };
    const world = await placed([chord, mouth], (w) => w.chart.focusOn(2000, 2000));
    try {
      const boxes = nameBoxes(world);
      assert.deepEqual(
        boxes.map((box) => box.text),
        ['The Chord', 'The mouth']
      );
      const a = boxes[0]!;
      const b = boxes[1]!;
      const grown = {
        x0: a.x0 - GAP + 1,
        y0: a.y0 - GAP + 1,
        x1: a.x1 + GAP - 1,
        y1: a.y1 + GAP - 1,
      };
      assert.ok(!meets(grown, b), 'the names touch');
      for (const box of [a, b]) {
        assert.ok(!crosses(box, ringOf(world, chord)) && !crosses(box, ringOf(world, mouth)));
      }
      holdsTheRule(world, chord, a);
      holdsTheRule(world, mouth, b);
    } finally {
      world.teardown();
    }
  });

  it('holds its point while two stand level, as the camera sways', async () => {
    const at = (deg: number) => ({
      xM: QUIET.x,
      yM: QUIET.y,
      distanceM: 2600,
      yawDeg: deg,
      pitchDeg: 55,
    });
    /** Which of the ring's 48 vertices stands highest on the screen. */
    const topVertex = (world: World): number => {
      let best = 0;
      let bestY = Infinity;
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const p = world.conn.projectPoint(
          QUIET.x + Math.cos(a) * QUIET.radiusM,
          QUIET.y + Math.sin(a) * QUIET.radiusM,
          null
        );
        if (p.y < bestY) [best, bestY] = [i, p.y];
      }
      return best;
    };
    const world = await placed([QUIET], (w) => w.conn.setFrame(at(0)));
    try {
      // Turn until the top passes to the next vertex: there the two stand
      // level, and a tenth of a degree either way swaps which is higher.
      let deg = 0;
      const first = topVertex(world);
      while (deg < 15) {
        world.conn.setFrame(at(deg + 0.1));
        world.frame(1);
        if (topVertex(world) !== first) break;
        deg += 0.1;
      }
      assert.ok(deg < 15, 'the premise: the top passes to another vertex');
      const seen: number[] = [];
      const tops: number[] = [];
      for (const turn of [deg, deg + 0.1, deg, deg + 0.1]) {
        world.conn.setFrame(at(turn));
        world.frame(2);
        const [box] = nameBoxes(world);
        assert.ok(box !== undefined);
        seen.push((box.x0 + box.x1) / 2);
        tops.push(highest(ringOf(world, QUIET)).x);
      }
      assert.ok(
        Math.max(...tops) - Math.min(...tops) > 10,
        'the premise: the highest point swaps ends'
      );
      assert.ok(
        Math.max(...seen) - Math.min(...seen) <= 3,
        `the name hopped along its ring: ${seen.map((x) => x.toFixed(1)).join(', ')}`
      );
    } finally {
      world.teardown();
    }
  });

  // A track's model shows the instant it resolves, so the name waits for the
  // mark; once arrived, the model counts as well as the mark, because a
  // structure stands far above its mark — a Sounding Spire is 265 m tall. A
  // track whose model has not loaded is its mark alone, and so is a ghost.
  for (const track of [
    { as: 'a hull', slug: 'corvette-hadron', inside: 0 },
    { as: 'a tall structure', slug: 'sounding-spire-hadron', inside: 120 },
    { as: 'a mark with no model', slug: null, inside: 0 },
  ]) {
    it(`steps aside for ${track.as} only once its mark has arrived`, async () => {
      const template =
        track.slug === null
          ? null
          : buildTemplate(
              await parsedModel(track.slug),
              track.slug === 'corvette-hadron'
                ? { unit: UnitKind.Corvette, faction: Faction.Hadron }
                : { structure: StructureKind.SoundingSpire, faction: Faction.Hadron }
            );
      // The Tier-4 track laid on the seabed under this ring's top, or `inside`
      // metres in from it: there a structure's mark sits clear below the name
      // and only its model reaches up through it.
      const mark: Mark = { ...QUIET, x: 2800, y: 2950 - track.inside };
      const contactsOn = (world: World) => {
        const snapshot = cannedSnapshot();
        const seabed = world.conn.seabedDepthAt(2800, 2600);
        return {
          ...snapshot,
          contacts: snapshot.contacts.map((c) => {
            if (c.id !== 104) return c;
            if (track.slug !== 'sounding-spire-hadron') return { ...c, depth: seabed };
            const { kind: _kind, heading: _heading, ...rest } = c;
            return { ...rest, structure: StructureKind.SoundingSpire, depth: seabed };
          }),
        };
      };
      const world = await placed(
        [mark],
        (w) => w.chart.focusOn(mark.x, mark.y),
        (w) => {
          w.chart.applySnapshot(contactsOn(w));
          // Not yet arrived, whatever the runner's clock does meanwhile.
          chartOf(w).tracked.get(104)!.firstSeenMs = performance.now() + 60_000;
        }
      );
      try {
        // The model handed to the track's handle as the loader would.
        if (template !== null) {
          const conn = world.conn as unknown as {
            trackHandles: Map<number, { model: unknown; modelKey: string }>;
            syncTracks(): void;
          };
          const handle = conn.trackHandles.get(104);
          assert.ok(handle !== undefined, 'the premise: the track is drawn as a model');
          handle.model = instantiate(template);
          handle.modelKey = 'test';
          conn.syncTracks();
          world.chart.applySnapshot(contactsOn(world));
          world.frame(2);
        }
        // The mark's core: its figure and the bar and glyph above it.
        const p = world.conn.projectPoint(2800, 2600, world.conn.seabedDepthAt(2800, 2600));
        const core = { x0: p.x - 8, y0: p.y - 30, x1: p.x + 8, y1: p.y };
        const [before] = nameBoxes(world);
        assert.ok(before !== undefined, 'the name is drawn');
        assert.ok(
          template === null
            ? meets(before, core)
            : world.conn.inkCrosses(before.x0, before.y0, before.x1, before.y1),
          'the premise: the track stands under the name'
        );
        assert.ok(centredOver(before, highest(ringOf(world, mark))), 'it waits for the mark');
        chartOf(world).tracked.get(104)!.firstSeenMs = performance.now() - 60_000;
        world.chart.applySnapshot(contactsOn(world));
        world.frame(2);
        const [after] = nameBoxes(world);
        assert.ok(after !== undefined, 'the name is drawn');
        assert.ok(
          !world.conn.inkCrosses(after.x0, after.y0, after.x1, after.y1),
          "the name sits on the arrived track's model"
        );
        if (track.inside === 0) assert.ok(!meets(after, core), 'the name sits on the arrived mark');
        holdsTheRule(world, mark, after);
      } finally {
        world.teardown();
      }
    });
  }

  it('holds the rule at every yaw, pitch, dolly and UI scale, in bounded work', async () => {
    const marks: Mark[] = [
      { id: 'mid', name: 'The arch', x: 2000, y: 2000, radiusM: 350 },
      { id: 'rim', name: 'The service lock', x: 2000, y: 250, radiusM: 500 },
      WIDE,
    ];
    for (const mark of marks) {
      const world = await placed([mark], () => {});
      try {
        for (const scale of [1, 1.5]) {
          world.chart.setUiScale(scale);
          for (const yawDeg of [0, 90, 180, 270]) {
            for (const pitchDeg of [10, 55, 88]) {
              for (const distanceM of [250, 2600, 9000]) {
                world.conn.setFrame({ xM: mark.x, yM: mark.y, distanceM, yawDeg, pitchDeg });
                world.frame(2);
                // Every view stands at the ring's centre, inside it, so its
                // name is on the ring or at the head of the water: never gone.
                const boxes = nameBoxes(world);
                assert.equal(
                  boxes.length,
                  1,
                  `${mark.id} unnamed at ${JSON.stringify(world.conn.frame)}`
                );
                holdsTheRule(world, mark, boxes[0]!, waterAt(scale));
                // Two sides' points at most, plus the head's slots.
                assert.ok(chartOf(world).markBoxesTried <= 400, 'unbounded work');
              }
            }
          }
        }
      } finally {
        world.teardown();
      }
    }
  });

  it('is tested on the pixels it is drawn on, at any phase of the sway (#1681)', async () => {
    // The frame CI failed on once. The sway moved the line by a fraction of a
    // pixel, and at these instants a corner of the box tested stood under a
    // pixel off the line beside its point, so rounding the foot to the pixel
    // drew the name across it. The suite pins the runner's own instant, and
    // 24 of 4,000 frames swept (2,000 instants at two UI scales) put the sway
    // there: about one run in 170.
    clock?.mock.restore();
    let at = 0;
    clock = mock.method(performance, 'now', () => at);
    const world = await placed([WIDE], () => {});
    try {
      for (const now of [1874, 1967.7, 4872.4, 5809.4, 6746.4, 6840.1]) {
        at = now;
        world.conn.setFrame({ xM: WIDE.x, yM: WIDE.y, distanceM: 9000, yawDeg: 270, pitchDeg: 10 });
        world.frame(2);
        const [box] = nameBoxes(world);
        assert.ok(box !== undefined, `named at ${now} ms`);
        // The premise: placed along the line, where the sway moves it, not
        // at the head of the water, which is fixed to the screen.
        const hold = chartOf(world).markHolds.get(WIDE.id);
        assert.ok(hold !== undefined && hold.mode !== HEAD, `on the far side at ${now} ms`);
        holdsTheRule(world, WIDE, box);
      }
    } finally {
      world.teardown();
    }
  });
});
