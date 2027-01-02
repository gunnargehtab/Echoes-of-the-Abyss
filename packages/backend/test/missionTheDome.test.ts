/**
 * The Attending 3, read and run — docs/mission-the-dome.md.
 *
 * `missions.test.ts` holds every mission to campaign.md §10's conventions; this
 * file holds The Dome to the things only its own document claims, and to the
 * three it claims that reading the table cannot establish:
 *
 * - **The seam** (§5, §11, §13). "Every position, period, hp and tick in §5 and
 *   §9 that *Baffle* authors is `baffle.ts`'s, unchanged, so a reader can hold
 *   the two documents side by side and find no seam." Trusting that is how a
 *   seam appears, so the picket, the convoy, both stations, the plant and the
 *   pack are asserted *against `baffle.ts` itself* rather than against numbers
 *   copied out of it — and the map's rows 2–8 against `fourthTrench.ts`.
 * - **The arithmetic** (§4, §6, §7, §11). Every range and every ratio the
 *   document states, against the shipped propagation model: the picket at 4.8
 *   and the array at 4.3, the Cruiser's 1,402 m against 4,204, the dome's ×1.16
 *   and ×1.07, §6's whole withdrawal ladder — 2.4, 2.8, 1.1, 0.82, 0.73 — the
 *   basin's 14.6 against an Interest of 55, the ping's 1,012 and 834 and its
 *   3,219 and 4,486 down the pipe. The document's numbers are exact and this
 *   file is what keeps them exact. **Every path mean is walked off
 *   `terrainFor(FOURTH_FOOT)`** rather than quoted from §7 (`pathMean`): a test
 *   that fed 0.307 and 1.53 back into `detectionRatio` would assert the
 *   document against itself and pass over a repainted map.
 * - **The close** (§8, §9). The mission is run twice, with and without
 *   `runsItsLength`, because the flag is a correction to §13 and a correction
 *   nobody can see is a correction nobody keeps: without it both terminal rows
 *   are Met on the pass `the-mouth` is revealed and the runtime closes at
 *   17:00 exactly.
 *
 * Three findings this file made against the document. All three have since been
 * carried into the document itself, so these assertions now hold the two sides
 * together rather than pulling them apart — which is the same job, and the day
 * either side drifts this file is still what notices:
 *
 * 1. **The gates do not begin where §6, §9 and §13 used to say they begin.**
 *    They said the gate fights begin when the convoy berths, at 05:00 and
 *    14:00, rather than as it passes. §9's own 02:30 leg parks the flagship
 *    112 m from `watch-one`
 *    and leaves it there until 05:00, and its 10:00 leg parks it 856 m from
 *    `watch-three` — inside a Cruiser's 900 m gun — until 13:30. Played
 *    passively, the first watch is gone at 02:55 and the second at 11:02, and
 *    neither of the two named gates is where anything happens. §9's conditional
 *    line goes the same way: it is authored to fire "at whichever of three
 *    things the picket stood into first — 05:00, 14:00 or 14:30", and it fires
 *    at 02:35.
 * 2. **The basin does not hold the depth §7 gives it.** Placed at 2,300 m by
 *    Intake's idiom, it is released on the first pass and homes to its
 *    species' 2,000 m. Nothing acoustic moves — the Echo Layer resolves on
 *    horizontal distance — so §4's and §7's readings all still hold, which is
 *    why the finding is an assertion here and not a change to the literal.
 * 3. **§7's and §11's Drift-side figures are read off an array that is not
 *    under Silent Running, and §3 puts all six under it at tick zero.** Both
 *    `listen` and `driftTick` read `Acoustic.sig`, which is 4.33 for a silent
 *    Chorister and not the roster's 16. So the array §7 once read at 4.3
 *    to 9.0 reads 1.2 to 2.4 as the mission is authored, and §11's ledger under
 *    the foot did not add up: the west cell carries 13 rather than 48, the
 *    array and the dome together carry 48 rather than 83 — twelve *under* the
 *    threshold — so the one thing at the foot that damages the ground is not
 *    the Cantorate's instrument after all. What does take that cell
 *    over is the yard's failing plant, standing in the same cell and striking
 *    at 35 for two seconds of every eight: 13 + 35 + 35 is §11's own 83,
 *    arrived at from the concern's side. Nothing here changes the literal —
 *    the ten `silent` beats are §3's and §10's, and the ledger is read by
 *    nobody (§11) — so both readings are asserted side by side.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { defineQuery } from 'bitecs';
import {
  ACTIVE_SONAR,
  Biome,
  DEPTH_BANDS,
  DRIFT,
  DepthBand,
  Faction,
  FaunaSpecies,
  FOURTH_CLOSURE_PICKET,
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
  crushAttritionPerSecond,
  detectionRatio,
  faunaStatsFor,
  requiredPressureRating,
  statsFor,
  structureStatsFor,
  thermoclineFactor,
  type EchoSnapshot,
} from '@echoes/shared';
import {
  FOURTH_FOOT,
  FOURTH_TRENCH,
  mapById,
  missionMapById,
  terrainFor,
} from '../src/sim/maps/index.ts';
import {
  ATTENDING_THE_DOME,
  LEDGER_BAFFLE,
  type MissionDefinition,
} from '../src/sim/missions/index.ts';
import { Health, Owner, Position, Unit } from '../src/sim/components.ts';
import { Match } from '../src/sim/match.ts';
import { objectiveViews, type MissionState } from '../src/sim/missions/view.ts';
import { shapeContains } from '../src/sim/terrain.ts';

const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;
const STEP_MS = 1000 / SIM.TICK_HZ;
const hulls = defineQuery([Unit, Owner]);
/** Between two reads of the rows, in ticks. */
const ECHO_PASS = SIM.TICK_HZ / SIM.ECHO_HZ;
const PLAYER = ATTENDING_THE_DOME.playerSlot;

const TRENCH_PF = PROPAGATION_FACTOR[Biome.AbyssalTrench];
const SUB = statsFor(UnitKind.AbyssalSubmersible);
const CHORISTER = statsFor(UnitKind.Chorister);
const CRUISER = statsFor(UnitKind.Cruiser);
const CORVETTE = statsFor(UnitKind.Corvette);
const BARGE = statsFor(UnitKind.Harvester);
const SOUNDER = faunaStatsFor(FaunaSpecies.Sounder);
const DOME_HYD = STRUCTURE_AURAS.CANTOR.HYD_CAP;

/** §11 — the two seats the mission's geometry is measured between. */
const BERTH = { x: 1500, y: 4500 };
/** §11 — the array's line, and the dome fifty metres south of it. */
const ARRAY_Y = 5450;

const unitsOf = (mission: MissionDefinition, slot: number) =>
  mission.parties.find((party) => party.slot === slot)!.units;
const byTag = (mission: MissionDefinition, tag: string) =>
  mission.parties.flatMap((p) => p.units).find((u) => u.tag === tag)!;
const structureByTag = (mission: MissionDefinition, tag: string) =>
  mission.parties.flatMap((p) => p.structures ?? []).find((s) => s.tag === tag)!;
const emitterByTag = (mission: MissionDefinition, tag: string) =>
  mission.parties.flatMap((p) => p.emitters ?? []).find((e) => e.tag === tag)!;
const beatsAt = (tick: number) => ATTENDING_THE_DOME.beats.filter((b) => b.atTick === tick);
const objective = (id: string) => ATTENDING_THE_DOME.objectives.find((o) => o.id === id)!;

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

/**
 * The water between two seats, off the shipped map rather than out of the
 * document.
 *
 * §7 states its path means as figures — 0.307 through the layer, 1.53 down the
 * pipe, 1.40 across Lay-by Two's vent — and a test that fed those numbers back
 * into `detectionRatio` would assert the document against itself: repaint a
 * region in `FOURTH_FOOT_GROUND` (shared `ground.ts`) and every ratio below
 * would still pass. So the
 * mean is walked out of `terrainFor(FOURTH_FOOT)` and the pair's thermocline
 * term is applied on top of it, exactly as `echoLayer.ts` folds the two.
 */
const FOOT = terrainFor(FOURTH_FOOT);
const pathMean = (
  a: { x: number; y: number; depthM?: number },
  b: { x: number; y: number; depthM?: number }
): number =>
  FOOT.pathPropagation(a.x, a.y, b.x, b.y) *
  (a.depthM === undefined || b.depthM === undefined ? 1 : thermoclineFactor(a.depthM, b.depthM));

/** What one seat reads of another, through the water the map actually paints. */
const readsAt = (
  sig: number,
  hyd: number,
  a: { x: number; y: number; depthM?: number },
  b: { x: number; y: number; depthM?: number }
): number => detectionRatio(sig, pathMean(a, b), dist(a, b), hyd);

/**
 * A shallow copy with the named keys dropped.
 *
 * The seam tests compare whole authored rows against `baffle.ts`'s and
 * `fourthTrench.ts`'s, and the only fields that are *meant* to differ are the
 * prose ones — a note that says which document is speaking, and the reading
 * this mission adds to an emitter that carried none.
 */
function without<T extends object>(value: T, ...keys: string[]): Record<string, unknown> {
  const copy = { ...value } as Record<string, unknown>;
  for (const key of keys) delete copy[key];
  return copy;
}

/**
 * The range at which SIG reaches HYD at a tier's multiple.
 *
 * Trench water by default, because §7's whole range table is down the pipe —
 * and open water on demand, for the one figure §4 quotes from outside it.
 */
function rangeAt(sig: number, hyd: number, multiple: number, pf = TRENCH_PF): number {
  let low = 1;
  let high = 40000;
  for (let i = 0; i < 80; i++) {
    const mid = (low + high) / 2;
    if (detectionRatio(sig, pf, mid, hyd) >= multiple) low = mid;
    else high = mid;
  }
  return Math.round(low);
}

/** Where in the 3-8 band a hull of this idle SIG sits (`acoustics.ts`). */
const silentSigOf = (idleSig: number): number =>
  SILENT_RUNNING.SIG_MIN +
  (SILENT_RUNNING.SIG_MAX - SILENT_RUNNING.SIG_MIN) * Math.min(1, Math.max(0, idleSig / 60));

/**
 * The Drift's ladder reads a *ratio*, scaled by §2's modifier table — which is
 * why §7's 14.6 and §4's 1,012 are not perceived loudness (`fauna.ts`, `listen`).
 */
const heardBySounder = (sig: number, distanceM: number, multiplier = 1): number =>
  detectionRatio(sig, TRENCH_PF, distanceM, SOUNDER.hyd) *
  DRIFT.DIRECTORATE_AGGRO_MULTIPLIER *
  multiplier;

function sounderRange(sig: number, want: number, multiplier: number): number {
  let low = 1;
  let high = 40000;
  for (let i = 0; i < 80; i++) {
    const mid = (low + high) / 2;
    if (heardBySounder(sig, mid, multiplier) >= want) low = mid;
    else high = mid;
  }
  return Math.round(low);
}

interface Run {
  outcome: MissionOutcome;
  epilogue: string;
  scenes: readonly string[];
  closedAtTick: number;
  objectives: { id: string; status: ObjectiveStatus }[];
  /** Every tick at which the count of live watch hulls changed. */
  losses: { tick: number; alive: number }[];
  /** Every authored line the run actually spoke, in the order it spoke them. */
  lines: { tick: number; speaker: string; text: string }[];
}

/**
 * Play the tide out with nobody at the panel, on a variant of the literal.
 *
 * Nothing here gives an order unless `drive` does: the picket is seated where
 * §11 seats it, silent from tick zero by the mission's own beats, and
 * everything that happens is the convoy's clock arriving.
 */
function runOut(
  mission: MissionDefinition,
  drive?: (own: EchoSnapshot, match: Match) => void
): Run {
  const match = new Match(missionMapById(mission.mapId)!, { mission, fauna: false, seed: 3 });
  const losses: Run['losses'] = [];
  const lines: Run['lines'] = [];
  let alive = -1;
  for (let tick = 0; tick <= T(21); tick++) {
    const snapshots = match.update(STEP_MS);
    lines.push(...match.takeMissionLines());
    const own = snapshots?.get(PLAYER);
    if (own !== undefined) {
      drive?.(own, match);
      const watch = own.units.filter((u) => u.kind === UnitKind.AbyssalSubmersible).length;
      if (watch !== alive) {
        alive = watch;
        losses.push({ tick: own.tick, alive: watch });
      }
    }
    if (match.missionOver !== null) break;
  }
  const over = match.missionOver;
  assert.ok(over !== null, 'the tide never closed');
  return {
    outcome: over.outcome,
    epilogue: over.epilogue,
    scenes: over.scenes,
    closedAtTick: match.world.tick,
    objectives: over.objectives,
    losses,
    lines,
  };
}

/**
 * The same tide with the concern's guns cold — the harness §8's count needs and
 * the mission does not have.
 *
 * The flag under test is about the *count*, not about the guns: a picket whole
 * and standing in its own seat at 17:00 is the run the document describes as
 * "the mouth is attended", and it is unreachable against an armed convoy in a
 * five-hundred-metre pipe. Disarming the convoy isolates the one question.
 */
function peaceable(runsItsLength: boolean): MissionDefinition {
  const mission = {
    ...ATTENDING_THE_DOME,
    parties: ATTENDING_THE_DOME.parties.map((party) =>
      party.slot === ATTENDING_THE_DOME.playerSlot
        ? party
        : {
            ...party,
            units: party.units.map(
              (unit) => without(unit, 'armed') as unknown as (typeof party.units)[number]
            ),
          }
    ),
  } as MissionDefinition & { runsItsLength?: true };
  if (!runsItsLength) delete mission.runsItsLength;
  return mission;
}

describe("the Fourth's Foot, as docs/mission-the-dome.md §11 paints it", () => {
  it("is `fourth-trench`'s chart a thousand metres longer, row for row", () => {
    // §11: "Rows 2–8 of the table below are `fourth-trench`'s regions to the
    // metre — the same shapes, biomes and floors — and row 1, the Margin, is
    // the same rectangle run a thousand metres further south."
    const trimmed = (region: object) => without(region, 'note');
    assert.deepEqual(
      FOURTH_FOOT.regions.slice(1, 8).map(trimmed),
      FOURTH_TRENCH.regions.slice(1, 8).map(trimmed),
      '§11: the Staging, both walls, the Trench, both lay-bys and the Deep Yard, to the metre'
    );
    // The Margin stays a rectangle in both (#1143, #1154): it is the whole
    // map, so it is the one region whose frame is the chart's own.
    const margin = FOURTH_FOOT.regions[0]!;
    const baffleMargin = FOURTH_TRENCH.regions[0]!;
    assert.ok(margin.shape === undefined && baffleMargin.shape === undefined, '§11: rect, both');
    assert.deepEqual(without(margin, 'note', 'heightM'), without(baffleMargin, 'note', 'heightM'));
    assert.equal(margin.heightM - baffleMargin.heightM, 1000, '§11: a thousand metres south');
    assert.equal(FOURTH_FOOT.heightM - FOURTH_TRENCH.heightM, 1000);
    // And to the metre on the ground too: the two maps paint every cell north
    // of the Fan's head alike, the margin's flanks of the yard included.
    const baffle = terrainFor(FOURTH_TRENCH);
    for (let y = 125; y < FOURTH_TRENCH.heightM - 250; y += 250) {
      for (let x = 125; x < FOURTH_TRENCH.widthM; x += 250) {
        assert.deepEqual(
          [FOOT.biomeAt(x, y), FOOT.floorAt(x, y), FOOT.ceilingAt(x, y)],
          [baffle.biomeAt(x, y), baffle.floorAt(x, y), baffle.ceilingAt(x, y)],
          `the cell at ${x},${y} differs between the two charts`
        );
      }
    }
  });

  it('paints the last three regions the Ledger never had a reason to draw', () => {
    const [fan, foot, galleries] = FOURTH_FOOT.regions.slice(8);
    assert.deepEqual(
      without(fan!, 'note'),
      {
        shape: 'polygon',
        points: [
          [750, 4750],
          [2250, 4750],
          [3000, 5250],
          [3000, 6000],
          [0, 6000],
          [0, 5250],
        ],
        biome: Biome.AbyssalTrench,
        floorM: 2000,
      },
      '§11: the Fan — where the shortcut meets the deep'
    );
    assert.deepEqual(
      without(foot!, 'note'),
      {
        shape: 'polygon',
        points: [
          [1000, 5250],
          [2000, 5250],
          [2250, 5750],
          [2250, 6000],
          [750, 6000],
          [750, 5750],
        ],
        biome: Biome.AbyssalTrench,
        floorM: 2400,
      },
      '§11: the Foot — the last bench'
    );
    assert.deepEqual(
      without(galleries!, 'note'),
      { x: 2250, y: 5000, widthM: 750, heightM: 1000, biome: Biome.CoralRuins, floorM: 2900 },
      "§11: Tessen's water, cut into the fan's east wall"
    );
    // §11: the head of the Fan is where Baffle's chart ran out of paper. Its
    // margin's last 250 m and this map's Fan meet at exactly that line, and
    // that row is the Fan's head and the margin's shelf either side of it.
    assert.ok(fan!.shape === 'polygon');
    assert.equal(Math.min(...fan!.points.map(([, y]) => y)), FOURTH_TRENCH.heightM - 250);
    const head = FOURTH_TRENCH.heightM - 125;
    for (let x = 125; x < FOURTH_FOOT.widthM; x += 250) {
      const want = x < 500 || x > 2500 ? [Biome.OpenWater, 1450] : [Biome.AbyssalTrench, 2000];
      assert.deepEqual([FOOT.biomeAt(x, head), FOOT.floorAt(x, head)], want, `x=${x}`);
    }
  });

  it('states every shape in whole cells, mines nothing, and seats one spawn at the mouth', () => {
    for (const region of FOURTH_FOOT.regions) {
      const metres =
        region.shape === 'polygon'
          ? region.points.flat()
          : [region.x, region.y, region.widthM, region.heightM];
      for (const value of metres) {
        assert.equal(value % FOURTH_FOOT.cellM, 0, `${region.note}: off the 250 m cell grid`);
      }
    }
    assert.equal(FOURTH_FOOT.cellM, 250);
    assert.equal(FOURTH_FOOT.floorM, 1450, '§11: base floor 1,450');
    assert.deepEqual(
      FOURTH_FOOT.spawns.map((s) => [s.x, s.y]),
      [[1500, 4000]],
      '§11: one spawn, at the mouth'
    );
    assert.deepEqual(FOURTH_FOOT.resources, [], '§11: a closure mines nothing');
    assert.deepEqual(FOURTH_FOOT.hazards, [], '§11: no hazard sites');
    assert.equal(ATTENDING_THE_DOME.fauna, false, '§11: every animal here is a beat');
  });

  it('is a mission map and is not in the public catalogue', () => {
    assert.equal(FOURTH_FOOT.seats, 1, '§11: one seat, not balanced');
    assert.equal(mapById('fourth-foot'), undefined, 'the skirmish screen would offer it');
    assert.equal(missionMapById('fourth-foot'), FOURTH_FOOT, 'resolved by mission id only');
  });

  it('teaches nothing about the shallow line, which is mission 4’s', () => {
    // §10: "The shallowest floor this map authors is the staging's 1,100 m,
    // seven hundred metres under the Shelf line, and no hull the player owns
    // leaves 1,600."
    const floors = FOURTH_FOOT.regions.map((r) => r.floorM).filter((f): f is number => f! > 1);
    assert.equal(Math.min(...floors), 1100, "§10: the staging's floor is the shallowest metre");
    assert.equal(1100 - DEPTH_BANDS[DepthBand.Shelf].max, 700, '§10: seven hundred under the line');
    const player = unitsOf(ATTENDING_THE_DOME, PLAYER);
    assert.equal(
      Math.min(...player.map((u) => u.depthM)),
      1600,
      '§10: nothing of the player’s leaves 1,600'
    );
  });

  it('wears the cell under the foot, and not for the reason §11 first gave', () => {
    // A finding, asserted so a correction is noticed — and since carried into
    // §11, which now names the plant. What it used to say: three Choristers
    // idling west of the foot sum 48 and wear nothing, three east of it plus
    // the Cantor's own 35 sum 83 against a threshold of 60 and wear that cell
    // at what was then 0.46 a second, and so the one thing at the foot that damages the
    // ground is the Cantorate's instrument.
    //
    // The geometry was right and the arithmetic was read off the Chorister's
    // *idle* 16 — but §3 seats all six under Silent Running at tick zero, and
    // `driftTick` sums `Acoustic.sig`, which is 4.33 for a silent hull. So the
    // west cell carries 13 and the array and dome together carry 48, which is
    // twelve *under* the bar. What actually takes that cell over is the yard's
    // failing plant, which stands in the same cell and strikes at 35 for two
    // seconds of every eight — 13 + 35 + 35 = 83, §11's own figure, arrived at
    // from the concern's side rather than the Cantorate's.
    const cells = DRIFT.HEALTH_REGIONS;
    assert.equal(FOURTH_FOOT.widthM / cells, 750, '§11: 750 m cells');
    assert.equal(FOURTH_FOOT.heightM / cells, 1500, '§11: by 1,500');
    const cellOf = (x: number, y: number) =>
      Math.floor((y / FOURTH_FOOT.heightM) * cells) * cells +
      Math.floor((x / FOURTH_FOOT.widthM) * cells);
    const array = unitsOf(ATTENDING_THE_DOME, PLAYER).filter((u) => u.role === 'array');
    const dome = structureByTag(ATTENDING_THE_DOME, 'dome');
    const plant = emitterByTag(ATTENDING_THE_DOME, 'yard-plant');
    const west = cellOf(1300, ARRAY_Y);
    const east = cellOf(dome.x, dome.y);
    assert.notEqual(west, east, '§11: the array straddles the boundary at x = 1,500');
    assert.equal(array.filter((h) => cellOf(h.x, h.y) === west).length, 3, '§11: three west');
    assert.equal(array.filter((h) => cellOf(h.x, h.y) === east).length, 3, '§11: three east');
    assert.equal(cellOf(plant.x, plant.y), east, "and the concern's plant with them");

    const silent = silentSigOf(CHORISTER.sigIdle);
    const cantor = structureStatsFor(StructureKind.Cantor).sigIdle;
    assert.equal(cantor, 35, "§11: the Cantor's own 35");
    assert.equal(3 * silent, 13, '§3, §11: three silent Choristers sum 13, not 48');
    assert.equal(3 * CHORISTER.sigIdle, 48, "§11's figure, at the idle SIG the mission never uses");
    assert.ok(
      3 * silent + cantor < DRIFT.HEALTH_SIG_THRESHOLD,
      '§11: the instrument wears nothing'
    );
    assert.equal(3 * silent + cantor + plant.sig, 83, "§11's 83, with the plant in the count");
    // 0.006 since #520 calibrated the drain against the sums a region actually
    // carries — which changes nothing about *which* source crosses the bar,
    // and everything about whether crossing it matters inside a tide. It does
    // not: half an hour to Strained, on a cell nobody is paid for.
    assert.equal(
      Number(((83 - DRIFT.HEALTH_SIG_THRESHOLD) * DRIFT.HEALTH_SIG_DRAIN_PER_S).toFixed(3)),
      0.006,
      '§11: 0.006 a second — for the two seconds in eight the plant is loud'
    );
  });
});

describe('the ground the tide stands on — §11, drawn in shapes (#1143, #1154)', () => {
  // Asked of the cell, never the point: a point inside a polygon can stand in
  // a cell the polygon does not claim (terrain.ts, `shapeContains`).
  const cellM = FOURTH_FOOT.cellM;
  const centre = (m: number) => (Math.floor(m / cellM) + 0.5) * cellM;
  /** The region that painted the cell under a point: the last whose shape holds its centre. */
  const regionAt = (x: number, y: number): string => {
    let name = '';
    for (const region of FOURTH_FOOT.regions) {
      if (shapeContains(region, centre(x), centre(y))) name = region.note!.split(' — ')[0]!;
    }
    return name;
  };
  const groundAt = (x: number, y: number) => [regionAt(x, y), FOOT.floorAt(x, y)];
  /** Every cell a straight line passes through, sampled every 5 m. */
  const cellsOn = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const n = Math.max(1, Math.ceil(dist(a, b) / 5));
    const cells = new Map<number, readonly [number, number]>();
    for (let i = 0; i <= n; i++) {
      const x = a.x + ((b.x - a.x) * i) / n;
      const y = a.y + ((b.y - a.y) * i) / n;
      cells.set(FOOT.cellIndexAt(x, y), [centre(x), centre(y)]);
    }
    return [...cells.values()];
  };
  const parties = ATTENDING_THE_DOME.parties;
  const moves = ATTENDING_THE_DOME.beats.flatMap((b) => (b.kind === 'move' ? [b] : []));
  const creatures = ATTENDING_THE_DOME.beats.flatMap((b) => (b.kind === 'creature' ? [b] : []));

  it('seats every hull, structure and emitter on the ground §11 gives it', () => {
    // The picket by its role, the array by its, and the convoy — which carries
    // none — at its muster.
    const units = parties.flatMap((p) => p.units);
    assert.equal(units.length, 14, 'the order of battle grew or shrank');
    for (const unit of units) {
      const want =
        unit.role === 'watch'
          ? ['The Trench', 1700]
          : unit.role === 'array'
            ? ['The Foot', 2400]
            : ['The Staging', 1100];
      assert.deepEqual(groundAt(unit.x, unit.y), want, unit.tag);
    }
    const placed = {
      dome: ['The Foot', 2400],
      'baffle-north': ['Lay-by One', 1700],
      'baffle-south': ['Lay-by Two', 1700],
      'yard-plant': ['The Deep Yard', 1650],
    } as const;
    for (const thing of parties.flatMap((p) => [...(p.structures ?? []), ...(p.emitters ?? [])])) {
      const want = thing.tag.startsWith('call-') ? ['The Fan', 2000] : placed[thing.tag as 'dome'];
      assert.deepEqual(groundAt(thing.x, thing.y), want, thing.tag);
    }
    const spawn = FOURTH_FOOT.spawns[0]!;
    assert.deepEqual(
      groundAt(spawn.x, spawn.y),
      ['The Trench', 1700],
      '§11: the spawn, at the mouth'
    );
  });

  it('keeps every leg of the convoy on the road, and every creature on its own ground', () => {
    // A leg is the line from where the hull stood to where it is sent. Every
    // cell on it is the staging, the trench, a pocket or the yard — or, on a
    // leg into or out of a pocket, the wall's rock whose corner the straight
    // line cuts — and the water it is sent to admits the depth it is sent at.
    const road = new Set([
      'The Staging',
      'The Trench',
      'Lay-by One',
      'Lay-by Two',
      'The Deep Yard',
    ]);
    const pocket = (p: { x: number; y: number }) => regionAt(p.x, p.y).startsWith('Lay-by');
    const walls = new Set(['The West Wall', 'The East Wall']);
    const at = new Map(parties.flatMap((p) => p.units).map((u) => [u.tag, { x: u.x, y: u.y }]));
    assert.equal(moves.length, 28, 'the convoy is four hulls on seven legs');
    for (const leg of moves) {
      const from = at.get(leg.tag)!;
      const cuts = pocket(from) || pocket(leg);
      for (const [x, y] of cellsOn(from, leg)) {
        const region = regionAt(x, y);
        assert.ok(
          road.has(region) || (cuts && walls.has(region)),
          `${leg.tag} at ${leg.atTick} crosses ${region}`
        );
      }
      assert.ok(FOOT.admits(leg.x, leg.y, leg.depthM!), `${leg.tag} at ${leg.atTick}`);
      at.set(leg.tag, leg);
    }
    for (const beat of creatures) {
      const where = beat.tag === 'the-basin' ? 'The Foot' : 'The Trench';
      for (const [x, y] of cellsOn(beat.spawnAt!, beat.driveTo)) {
        assert.equal(regionAt(x, y), where, `${beat.tag} leaves ${where}`);
      }
      assert.ok(FOOT.admits(beat.spawnAt!.x, beat.spawnAt!.y, beat.spawnAt!.depthM), beat.tag);
    }
  });

  it('counts at the mouth on trench water, every cell of it', () => {
    const mouth = ATTENDING_THE_DOME.regions.find((r) => r.id === 'the-mouth')!;
    let cells = 0;
    for (let y = cellM / 2; y < FOURTH_FOOT.heightM; y += cellM) {
      for (let x = cellM / 2; x < FOURTH_FOOT.widthM; x += cellM) {
        if (!shapeContains(mouth, x, y)) continue;
        cells++;
        assert.deepEqual(groundAt(x, y), ['The Trench', 1700], `the mouth at ${x},${y}`);
      }
    }
    assert.equal(cells, 6, '§11: the trench’s last three quarters of a kilometre above the yard');
  });

  it('walls the pipe, so the trench is the only road from the staging south', () => {
    // §1, §11: the trench is a five-hundred-metre pipe. Its two columns have
    // rock beside them on every row from the staging to the yard, but for the
    // two pockets, which have rock on their other three sides.
    const solid = (x: number, y: number) =>
      [0, 1000, 1600, 1700, 2000, 2400].every((d) => !FOOT.admits(x, y, d));
    for (let y = 875; y < 4250; y += cellM) {
      for (const x of [1125, 1875]) {
        const pocket = (x === 1125 && y === 1875) || (x === 1875 && y === 3125);
        assert.equal(solid(x, y), !pocket, `the pipe's wall at ${x},${y}`);
      }
    }
    for (const [x, y, out] of [
      [1125, 1875, 875],
      [1875, 3125, 2125],
    ] as const) {
      for (const [nx, ny] of [
        [out, y],
        [x, y - cellM],
        [x, y + cellM],
      ] as const) {
        assert.ok(solid(nx, ny), `the pocket at ${x},${y} opens at ${nx},${ny}`);
      }
    }
    // And at every depth, water reached from the staging without entering the
    // pipe never leaves the staging's three rows.
    for (let depth = 0; depth <= 3000; depth += 50) {
      const seen = new Set<string>();
      const queue: [number, number][] = [];
      for (let x = cellM / 2; x < FOURTH_FOOT.widthM; x += cellM) {
        if (FOOT.admits(x, cellM / 2, depth))
          (seen.add(`${x},${cellM / 2}`), queue.push([x, cellM / 2]));
      }
      while (queue.length > 0) {
        const [x, y] = queue.shift()!;
        assert.ok(y < 750, `the staging leaks south at ${x},${y} at ${depth} m`);
        for (const [nx, ny] of [
          [x + cellM, y],
          [x - cellM, y],
          [x, y + cellM],
          [x, y - cellM],
        ] as const) {
          if (nx < 0 || ny < 0 || nx >= FOURTH_FOOT.widthM || ny >= FOURTH_FOOT.heightM) continue;
          if (seen.has(`${nx},${ny}`) || regionAt(nx, ny) === 'The Trench') continue;
          if (!FOOT.admits(nx, ny, depth)) continue;
          seen.add(`${nx},${ny}`);
          queue.push([nx, ny]);
        }
      }
    }
  });

  it("leaves the Fan's shelf corners off every line between two seats or orders", () => {
    // §11: five cells at the Fan's head are the margin's shelf now, PF 1.0
    // rather than 1.6, and no straight line between two places this mission
    // seats or sends anything crosses one.
    const shelf: string[] = [];
    for (let y = 4875; y < FOURTH_FOOT.heightM; y += cellM) {
      for (let x = cellM / 2; x < FOURTH_FOOT.widthM; x += cellM) {
        if (regionAt(x, y) === 'The Margin') shelf.push(`${x},${y}`);
      }
    }
    assert.deepEqual(shelf, ['125,4875', '375,4875', '2625,4875', '2875,4875', '125,5125']);
    const places = [
      ...parties.flatMap((p) => [...p.units, ...(p.structures ?? []), ...(p.emitters ?? [])]),
      ...moves,
      ...creatures.flatMap((b) => [b.spawnAt!, b.driveTo]),
    ];
    for (const a of places) {
      for (const b of places) {
        for (const [x, y] of cellsOn(a, b)) {
          assert.ok(
            !shelf.includes(`${x},${y}`),
            `${a.x},${a.y} to ${b.x},${b.y} crosses the shelf`
          );
        }
      }
    }
  });

  it('keeps the bench south of y 5,250, and the array, the dome and the basin in one water', () => {
    // §11: the Foot's north edge stays on y 5,250, so it comes no nearer the
    // berth; its northern corners fell to the Fan, and the array at 2,300 m
    // still reaches every seat on the bench and the basin's. The galleries'
    // 2,900 m opens off the bench's east side at that depth, as it always did.
    const array = unitsOf(ATTENDING_THE_DOME, PLAYER).filter((u) => u.role === 'array');
    const depth = array[0]!.depthM;
    const key = (x: number, y: number) => `${centre(x)},${centre(y)}`;
    const start = [centre(array[0]!.x), centre(array[0]!.y)] as const;
    const seen = new Set([key(...start)]);
    const queue: (readonly [number, number])[] = [start];
    while (queue.length > 0) {
      const [x, y] = queue.shift()!;
      for (const [nx, ny] of [
        [x + cellM, y],
        [x - cellM, y],
        [x, y + cellM],
        [x, y - cellM],
      ] as const) {
        if (nx < 0 || ny < 0 || nx >= FOURTH_FOOT.widthM || ny >= FOURTH_FOOT.heightM) continue;
        if (seen.has(key(nx, ny)) || !FOOT.admits(nx, ny, depth)) continue;
        seen.add(key(nx, ny));
        queue.push([nx, ny]);
      }
    }
    const basin = creatures.find((b) => b.tag === 'the-basin')!.spawnAt!;
    const dome = structureByTag(ATTENDING_THE_DOME, 'dome');
    for (const seat of [...array, dome, basin]) {
      assert.ok(seen.has(key(seat.x, seat.y)), `${seat.x},${seat.y} is cut off at ${depth} m`);
    }
    for (const at of seen) {
      const [x, y] = at.split(',').map(Number) as [number, number];
      assert.ok(['The Foot', 'The Freight Galleries'].includes(regionAt(x, y)), at);
    }
    // The bench's first row is y 5,250–5,500, and on it the corners fell to
    // the Fan: columns 4 to 7 are the Foot's, and no row north of it is.
    const bench: string[] = [];
    for (let y = cellM / 2; y < FOURTH_FOOT.heightM; y += cellM) {
      for (let x = cellM / 2; x < FOURTH_FOOT.widthM; x += cellM) {
        if (regionAt(x, y) !== 'The Foot') continue;
        assert.ok(y > 5250, `the bench reaches ${x},${y}, nearer the berth`);
        if (y < 5500) bench.push(`${x}`);
      }
    }
    assert.deepEqual(bench, ['1125', '1375', '1625', '1875'], "the bench's first row");
  });
});

describe('the picket and the array, as docs/mission-the-dome.md §2 and §3 seat them', () => {
  const player = ATTENDING_THE_DOME.parties.find((p) => p.slot === PLAYER)!;
  const watch = player.units.filter((u) => u.role === 'watch');
  const array = player.units.filter((u) => u.role === 'array');

  it('is *Baffle*’s picket, seat for seat, and the seam is asserted rather than trusted', () => {
    // §3: "*Baffle*'s four, in *Baffle*'s seats." §13 calls the inheritance "a
    // decision, not a build", so this compares against `baffle.ts` itself: a
    // number changed on either side fails here rather than in a reading.
    const theirs = unitsOf(LEDGER_BAFFLE, 2).map((u) => [u.kind, u.x, u.y, u.depthM, u.armed]);
    const ours = watch.map((u) => [u.kind, u.x, u.y, u.depthM, u.armed]);
    assert.deepEqual(ours, theirs, '§3, §5: the same four hulls in the same four seats');
    assert.equal(watch.length, 4, '§3: four Abyssal Submersibles in two standing watches');
  });

  it('fields six Choristers on the last bench, each carrying the refit §13 requires', () => {
    assert.equal(array.length, 6, '§3: six under the dome — the cohort hull, fielded at last');
    assert.deepEqual(
      array.map((u) => u.x),
      [1300, 1380, 1460, 1540, 1620, 1700],
      '§11: (1300…1700 step 80)'
    );
    for (const hull of array) {
      assert.equal(hull.kind, UnitKind.Chorister);
      assert.equal(hull.y, ARRAY_Y, '§11: one line across the foot');
      assert.equal(hull.depthM, 2300, '§11: 2,300 m over a 2,400 m floor');
      assert.equal(hull.armed, true, '§3: every hull is armed');
      // §13's finding: `missions.test.ts` reads the *hull's* rating, not
      // `effectivePressureRating`, so the Directorate's PR-3 baseline does not
      // rescue a PR-2 Chorister here and the refit must be written on all six.
      assert.equal(hull.pressureRating, 3, '§3, §13: `pressureRating: 3` authored');
    }
    assert.equal(CHORISTER.pressureRating, 2, "§13: the roster's hull is PR-2");
    assert.equal(requiredPressureRating(2300), 3, '§11: the Abyssal band starts at 1,800 m');
    assert.ok(
      crushAttritionPerSecond(CHORISTER.pressureRating, 2300) > 0,
      '§13: without the refit the array takes unhealable crush where it stands'
    );
    assert.equal(crushAttritionPerSecond(3, 2300), 0, 'and with it, none');
  });

  it('seats ten hulls silent at tick zero, at the loudness §13 corrects §6 and §7 to', () => {
    // §3: "Ten `silent` beats at tick zero." §10 calls them the campaign's
    // introduction of the toggle — the tide opens with the button pressed.
    const silent = beatsAt(0).filter((b) => b.kind === 'silent');
    assert.equal(silent.length, 10, '§3: four watch hulls and six Choristers');
    for (const beat of silent) {
      assert.equal(beat.kind === 'silent' ? beat.active : false, true);
    }
    assert.deepEqual(
      silent.map((b) => (b.kind === 'silent' ? b.tag : '')).sort(),
      [...watch, ...array].map((u) => u.tag).sort(),
      '§3: every hull the mission places, and nothing else'
    );
    // §13: "so §6 and §7 price a silent picket at 4.8 rather than 8".
    assert.equal(silentSigOf(SUB.sigIdle).toFixed(2), '4.83', '§3: an Abyssal Submersible at 4.8');
    assert.equal(silentSigOf(CHORISTER.sigIdle).toFixed(2), '4.33', '§3: a Chorister at 4.3');
    assert.ok(
      silentSigOf(SUB.sigIdle) > SILENT_RUNNING.SIG_MIN &&
        silentSigOf(SUB.sigIdle) < SILENT_RUNNING.SIG_MAX,
      '§3: the 3-8 band is entered by idle SIG, not by faction'
    );
    assert.equal(
      Math.round(ATTENDING_THE_DOME.silenceCeilingSig - silentSigOf(SUB.sigIdle)),
      25,
      '§3: under the silence ceiling by twenty-five'
    );
  });

  it('withholds three affordances and hands the ping over, which is the mission', () => {
    const locked = new Set(ATTENDING_THE_DOME.locks.map((l) => l.ability));
    assert.ok(!locked.has('activeSonar'), '§3, §4: campaign.md §10 hands the button over here');
    assert.ok(!locked.has('weapons'), '§3: the first Directorate guns pointed at another navy');
    assert.ok(!locked.has('torpedoes'));
    assert.ok(!locked.has('noisemakers'), '§3: the seekers listen at HYD 70');
    assert.ok(locked.has('construction'), '§3: the inquiry’s water is not re-rigged');
    assert.ok(locked.has('mines'), '§3: nothing is left in closed water');
    assert.ok(locked.has('depthCharges'));
    assert.equal(ATTENDING_THE_DOME.escortRadiusM, 0, '§3: nothing here is freight');
    assert.equal(ATTENDING_THE_DOME.startingNodules, undefined, '§3: no starting nodules');
  });

  it('seats four parties and leaves the court empty, and the Call holds no hulls', () => {
    // §2: "Four parties and a court slot… Slot 1 is the court's, and nothing is
    // ever seated on it."
    assert.deepEqual(
      ATTENDING_THE_DOME.parties.map((p) => p.slot),
      [0, 2, 3, 4],
      '§2: the picket, the convoy, the yard and the Call'
    );
    assert.equal(ATTENDING_THE_DOME.courtSlot, 1, '§2: the ledger’s other end');
    assert.equal(ATTENDING_THE_DOME.playerFaction, Faction.Directorate);
    const call = ATTENDING_THE_DOME.parties.find((p) => p.slot === 4)!;
    assert.equal(
      call.units.length,
      0,
      '§2, §13: hostility is Owner.slot — a friendly hull would be shot'
    );
    assert.equal(call.emitters?.length, 6, '§4: six sounds and nothing else');
    assert.equal(
      call.faction,
      Faction.Directorate,
      '§2: it carries a faction because a party must, so the Drift hears it at ×0.4'
    );
  });
});

describe('the dome and the ledger, as docs/mission-the-dome.md §4 prices them', () => {
  it('is worth most to the hull that costs least, to two decimal places', () => {
    // §4.1: range scales as hearing raised to one over the attenuation
    // exponent of 1.6 — ×1.16 to a Chorister, ×1.07 to an Abyssal Submersible,
    // ×1.29 to a Corvette.
    const gain = (from: number, to: number) => Number(Math.pow(to / from, 1 / 1.6).toFixed(2));
    assert.equal(STRUCTURE_AURAS.CANTOR.HYD_BONUS, 25, '§3: +25 HYD');
    assert.equal(STRUCTURE_AURAS.CANTOR.HYD_CAP, 95, '§3: capped at 95');
    assert.equal(STRUCTURE_AURAS.CANTOR.RADIUS_M, 1200, '§3: within 1,200 m');
    assert.equal(gain(CHORISTER.hyd, DOME_HYD), 1.16, '§4: ×1.16 to a Chorister — 75 → 95');
    assert.equal(gain(SUB.hyd, DOME_HYD), 1.07, '§4: ×1.07 to the hull they paid most for');
    assert.equal(gain(CORVETTE.hyd, 75), 1.29, "§4: ×1.29 to a Corvette — nobody's, here");
    assert.equal(
      rangeAt(CRUISER.sigCruise, DOME_HYD, TIER_THRESHOLD_MULTIPLIER.CONTACT),
      9022,
      '§4, §7: under the dome a Chorister holds a Cruiser from 9,022 m of trench'
    );
    assert.equal(
      rangeAt(35, DOME_HYD, TIER_THRESHOLD_MULTIPLIER.CONTACT),
      6127,
      "§7: and the yard's plant from 6,127"
    );
  });

  it('stands over the array and not over the picket, which is the whole joke', () => {
    // §4.2: the guns that owe the debt are four kilometres from the hulls that
    // lose the ears. That is geometry, so it is measured.
    const dome = structureByTag(ATTENDING_THE_DOME, 'dome');
    assert.equal(dome.kind, StructureKind.Cantor);
    assert.deepEqual([dome.x, dome.y, dome.depthM], [1500, 5500, 2300], '§3: the last bench');
    const player = ATTENDING_THE_DOME.parties.find((p) => p.slot === PLAYER)!;
    for (const hull of player.units.filter((u) => u.role === 'array')) {
      assert.ok(
        dist(dome, hull) < STRUCTURE_AURAS.CANTOR.RADIUS_M,
        `${hull.tag} is outside the dome`
      );
    }
    for (const hull of player.units.filter((u) => u.role === 'watch')) {
      assert.ok(
        dist(dome, hull) > STRUCTURE_AURAS.CANTOR.RADIUS_M,
        `${hull.tag} is inside the dome, and §4.2's joke needs it outside`
      );
    }
    assert.ok(
      dist(dome, byTag(ATTENDING_THE_DOME, 'watch-three')) > 1700,
      '§4.2: four kilometres from the hull that spent it, near enough'
    );
  });

  it('runs the ledger on a role that is not the one being helped', () => {
    assert.equal(ATTENDING_THE_DOME.arrayTag, 'dome', '§4: the instrument the court withdraws');
    assert.equal(
      ATTENDING_THE_DOME.silenceRole,
      'watch',
      '§13: for the first time, not the helped role'
    );
    assert.equal(ATTENDING_THE_DOME.silenceCeilingSig, 30, '§4: thirty per hull');
    assert.equal(ATTENDING_THE_DOME.debtCapS, 30, '§4: thirty seconds of debt');
    assert.equal(ATTENDING_THE_DOME.sigBudget, 28, "§4: an Abyssal Submersible's cruise");
    // §4: "twenty-eight is two below the thirty that costs the array its dome",
    // and it is the first budget in the campaign pitched against a sanction.
    assert.equal(ATTENDING_THE_DOME.silenceCeilingSig - ATTENDING_THE_DOME.sigBudget, 2);
    assert.equal(SUB.sigIdle, 22, '§4: under');
    assert.equal(SUB.sigCruise, 28, '§4: under');
    assert.equal(SUB.sigIdle + SUB.sigFiringBurst, 42, '§4: one that fires is over');
    assert.equal(SUB.sigCruise + SUB.sigFiringBurst, 48, '§4: and over cruising');
    assert.equal(SILENT_RUNNING.BREAK_SILENCE_SIG_SPIKE, 40, '§4: dropping it spikes +40');
    assert.equal(SILENT_RUNNING.BREAK_SILENCE_DURATION_S, 2, '§4: for two seconds');
  });
});

describe('the Call, as docs/mission-the-dome.md §4 sounds it', () => {
  const voices = ATTENDING_THE_DOME.parties.find((p) => p.slot === 4)!.emitters!;

  it('is six voices on six periods, five seconds on, for two minutes', () => {
    assert.equal(voices.length, 6);
    assert.deepEqual(
      voices.map((v) => v.periodTicks / SIM.TICK_HZ),
      [7, 9, 11, 13, 15, 17],
      '§4.3: the periods that beat against each other'
    );
    for (const v of voices) {
      assert.equal(v.sig, CHORISTER.sigIdle, '§4.3: the loudness of a Chorister at rest');
      assert.equal(v.onTicks / SIM.TICK_HZ, 5, '§4.3: five seconds on');
      assert.equal(v.depthM, 1950, '§11: standing in the Fan, over a 2,000 m floor');
      assert.equal(
        v.hp,
        5000,
        '§4.3, §13: eighty-three seconds of a Cruiser against a two-minute window'
      );
      assert.equal(v.fromTick, T(13), '§9: the Call opens at 13:00');
      assert.equal(v.untilTick, T(15), '§9: and closes at 15:00');
    }
    assert.equal((T(15) - T(13)) / SIM.TICK_HZ, 120, '§5: from 13:00 to 15:00');
    // §13: a Cruiser at 60 a second needs 83 s to argue with one of them.
    assert.equal(Math.round(5000 / 60), 83);
  });

  it('spreads as a cohort at rest would, north of and above the six that are real', () => {
    assert.deepEqual(
      voices.map((v) => [v.tag, v.x, v.y]),
      [
        ['call-a', 1300, 5050],
        ['call-b', 1450, 5000],
        ['call-c', 1600, 5100],
        ['call-d', 1750, 5050],
        ['call-e', 1900, 5150],
        ['call-f', 1400, 5150],
      ],
      '§4.3: the spread, verbatim'
    );
    // §6: "Six of the cohort *are* at the foot — three to four hundred metres
    // south of the phantom and three hundred and fifty deeper."
    const array = unitsOf(ATTENDING_THE_DOME, PLAYER).filter((u) => u.role === 'array');
    const southward = voices.map((v) => ARRAY_Y - v.y);
    assert.equal(Math.min(...southward), 300, '§6: three hundred metres at the nearest');
    // §6 rounds this to "three to four hundred"; the furthest voice is 450 m
    // north of the array line and the spread's mean is 367. The metres are the
    // spread §4.3 authors, so the prose is the loose end and it is recorded
    // here rather than corrected into either file.
    assert.equal(Math.max(...southward), 450, '§4.3: and four hundred and fifty at the furthest');
    assert.equal(Math.round(southward.reduce((a, b) => a + b, 0) / southward.length), 367);
    for (const v of voices) {
      assert.ok(v.y < ARRAY_Y, `${v.tag}: the real six are south of the phantom`);
      assert.equal(2300 - v.depthM, 350, '§6: and three hundred and fifty deeper');
    }
    // The array is close enough to the lie to hear all six of it, which is why
    // §6 says the count is free and the difficulty was never the hearing.
    const gaps = voices.map((v) => Math.min(...array.map((h) => dist(v, h))));
    assert.ok(Math.max(...gaps) < 500, `§6: ${gaps.map((g) => Math.round(g)).join(', ')} m`);
  });

  it('carries one reading, so the count cannot be padded by hearing the same lie six times', () => {
    const attendable = voices.filter((v) => v.reading !== undefined);
    assert.equal(attendable.length, 1, '§6: the other five carry no reading');
    assert.equal(attendable[0]!.tag, 'call-a');
    assert.match(
      attendable[0]!.reading!.entered,
      /^Entered: a cohort at the foot, six/,
      '§6, verbatim'
    );
    assert.match(attendable[0]!.reading!.gap, /heard their own voice as nothing/, '§6, verbatim');
    // §6: at Track from 400 m, which is what "this mission makes it free, on
    // purpose" means — the difficulty was never the hearing.
    const array = unitsOf(ATTENDING_THE_DOME, PLAYER).filter((u) => u.role === 'array');
    assert.equal(
      Math.round(Math.min(...array.map((h) => dist(attendable[0]!, h)))),
      400,
      '§6: 400 m'
    );
    assert.ok(400 < rangeAt(CHORISTER.sigIdle, DOME_HYD, TIER_THRESHOLD_MULTIPLIER.TRACK));
  });
});

describe('what is heard, as docs/mission-the-dome.md §7 measures it', () => {
  it('states the trench’s range table exactly, in both directions', () => {
    const M = TIER_THRESHOLD_MULTIPLIER;
    assert.equal(TRENCH_PF, 1.6, '§1: no secrets down its length, only distances');
    // The picket's ears, pointed down the pipe.
    assert.equal(rangeAt(CRUISER.sigCruise, SUB.hyd, M.CONTACT), 8416);
    assert.equal(rangeAt(CRUISER.sigCruise, SUB.hyd, M.CLASSIFICATION), 4747);
    assert.equal(rangeAt(CRUISER.sigCruise, SUB.hyd, M.TRACK), 3538);
    assert.equal(rangeAt(CRUISER.sigIdle, SUB.hyd, M.CONTACT), 7581);
    assert.equal(rangeAt(CORVETTE.sigCruise, SUB.hyd, M.CONTACT), 4972);
    assert.equal(rangeAt(CORVETTE.sigCruise, SUB.hyd, M.CLASSIFICATION), 2804);
    assert.equal(rangeAt(BARGE.sigCruise, SUB.hyd, M.CONTACT), 6213);
    // The concern's ears, pointed back — and the two and a half kilometres of
    // pipe that silence is worth (§6).
    assert.equal(rangeAt(SUB.sigCruise, CRUISER.hyd, M.CONTACT), 4204);
    assert.equal(rangeAt(SUB.sigCruise, CRUISER.hyd, M.BEARING), 3263);
    assert.equal(rangeAt(SUB.sigCruise, CRUISER.hyd, M.CLASSIFICATION), 2371);
    assert.equal(rangeAt(SUB.sigCruise, CRUISER.hyd, M.TRACK), 1768);
    assert.equal(rangeAt(SUB.sigIdle, CRUISER.hyd, M.CONTACT), 3616);
    assert.equal(rangeAt(silentSigOf(SUB.sigIdle), CRUISER.hyd, M.CONTACT), 1402);
    assert.equal(rangeAt(SUB.sigCruise + SUB.sigFiringBurst, CRUISER.hyd, M.CONTACT), 5888);
    assert.equal(rangeAt(SUB.sigCruise + SUB.sigFiringBurst, CRUISER.hyd, M.TRACK), 2476);
    assert.equal(
      Math.round((4204 - 1402) / 100) * 100,
      2800,
      '§6: silence is worth two and a half kilometres of the pipe, and a little more'
    );
  });

  it('hears the muster through the layer from one end and not from the other', () => {
    // §7: "The path mean from the flagship to `watch-one` is 0.307 over 856 m
    // and the first watch still holds an idling Cruiser at Track (ratio 6.3)."
    const flagship = byTag(ATTENDING_THE_DOME, 'flagship');
    const watchOne = byTag(ATTENDING_THE_DOME, 'watch-one');
    assert.equal(Math.round(dist(flagship, watchOne)), 856, '§7: 856 m');
    // The path mean is walked off the map, not quoted: the staging's 0.45 for
    // as far as the muster sits in it, the trench's 1.6 for the rest, times the
    // 0.3 the layer charges a pair with one end above the duct and one below.
    const mean = pathMean(flagship, watchOne);
    assert.equal(thermoclineFactor(flagship.depthM, watchOne.depthM), 0.3, '§13: across the layer');
    assert.ok(
      Math.abs(mean - 0.307) < 0.001,
      `§7: the path mean 0.307, measured ${mean.toFixed(4)} — §7 states it to three places`
    );
    const ratio = readsAt(CRUISER.sigIdle, SUB.hyd, flagship, watchOne);
    assert.ok(Math.abs(ratio - 6.3) < 0.05, `§7: ratio 6.3, got ${ratio.toFixed(2)}`);
    assert.ok(
      ratio >= TIER_THRESHOLD_MULTIPLIER.TRACK,
      '§7: Track — the picket knows it is coming'
    );
    // §7: "through the same layer the second watch reads 0.95 and the array
    // 0.56, which is nothing at all. The picket knows the convoy is coming and
    // the Cantorate does not."
    const watchThree = byTag(ATTENDING_THE_DOME, 'watch-three');
    assert.equal(
      readsAt(CRUISER.sigIdle, SUB.hyd, flagship, watchThree).toFixed(2),
      '0.95',
      '§7: the second watch, through the same layer'
    );
    const arrayWest = byTag(ATTENDING_THE_DOME, 'array-one');
    const arrayHeard = readsAt(CRUISER.sigIdle, DOME_HYD, flagship, arrayWest);
    assert.equal(arrayHeard.toFixed(2), '0.56', '§7: and the array at 0.56');
    assert.ok(arrayHeard < TIER_THRESHOLD_MULTIPLIER.CONTACT, '§7: which is nothing at all');
    // And the dive at 02:30, which the array reads only because of the dome.
    const dive = beatsAt(T(2, 30)).find((b) => b.kind === 'move' && b.tag === 'flagship')!;
    assert.equal(
      dive.kind === 'move' ? dive.depthM : undefined,
      1600,
      '§13: the move beat carries a depth'
    );
    const array = byTag(ATTENDING_THE_DOME, 'array-four');
    // Both ends at 1,600 m and 2,300 m — under the duct's 1,300 m bottom — so
    // the layer stops applying and what is left is the pipe's own water.
    const dived = { x: 1500, y: 1100, depthM: 1600 };
    const reach = dist(dived, array);
    assert.equal(Math.round(reach), 4350, '§7: 4,350 m south');
    assert.equal(thermoclineFactor(dived.depthM, array.depthM), 1, '§7: the layer stops applying');
    assert.equal(pathMean(dived, array).toFixed(2), '1.53', '§7: a path averaging 1.53, measured');
    const withDome = readsAt(CRUISER.sigCruise, DOME_HYD, dived, array);
    const bare = readsAt(CRUISER.sigCruise, CHORISTER.hyd, dived, array);
    assert.equal(withDome.toFixed(2), '3.08', '§7: 3.08 — Classification');
    assert.ok(
      withDome >= TIER_THRESHOLD_MULTIPLIER.CLASSIFICATION,
      `§7: Classification (${withDome.toFixed(2)})`
    );
    assert.equal(bare.toFixed(1), '2.4', '§7: 2.4 at the Chorister’s own 75');
    assert.ok(bare < TIER_THRESHOLD_MULTIPLIER.CLASSIFICATION, '§7: Bearing without it');
    assert.ok(bare >= TIER_THRESHOLD_MULTIPLIER.BEARING, `§7: 2.4 (${bare.toFixed(2)})`);
  });

  it('prices the withdrawal §6 offers, in the water the two pockets actually paint', () => {
    // §6's own ladder, and the argument the mission is: "A watch that yields is
    // barely heard, and then not at all." Every figure here is a ratio over a
    // path that crosses Lay-by Two's vent at 0.45, so quoting 1.6 flat would
    // read them all too loud — which is why the mean is walked rather than
    // assumed.
    const silent = silentSigOf(SUB.sigIdle);
    const laybyTwo = { x: 1850, y: 3150, depthM: 1650 };
    const mouth = { x: 1500, y: 3700, depthM: 1600 };
    const watchThree = byTag(ATTENDING_THE_DOME, 'watch-three');
    const watchFour = byTag(ATTENDING_THE_DOME, 'watch-four');
    assert.equal(Math.round(dist(laybyTwo, watchThree)), 750, '§6: 750 m');
    assert.equal(Math.round(dist(laybyTwo, watchFour)), 678, '§6: and 678 m');
    const seatedThree = readsAt(silent, CRUISER.hyd, laybyTwo, watchThree);
    const seatedFour = readsAt(silent, CRUISER.hyd, laybyTwo, watchFour);
    assert.equal(seatedThree.toFixed(1), '2.4', '§6: 2.4 in its own seat');
    assert.equal(seatedFour.toFixed(1), '2.8', '§6: and 2.8');
    assert.ok(
      seatedThree < TIER_THRESHOLD_MULTIPLIER.CLASSIFICATION &&
        seatedThree >= TIER_THRESHOLD_MULTIPLIER.BEARING,
      '§6: Bearing'
    );
    assert.ok(
      seatedFour < TIER_THRESHOLD_MULTIPLIER.TRACK &&
        seatedFour >= TIER_THRESHOLD_MULTIPLIER.CLASSIFICATION,
      '§6: and Classification, not Track'
    );
    // "Withdrawn a kilometre and a half up the axis to y 2,000 it reads 1.1; at
    // y 1,800 it reads 0.82 and is nothing."
    const up = (y: number) => ({ x: 1500, y, depthM: 1600 });
    assert.equal(readsAt(silent, CRUISER.hyd, laybyTwo, up(2000)).toFixed(1), '1.1', '§6: 1.1');
    const gone = readsAt(silent, CRUISER.hyd, laybyTwo, up(1800));
    assert.equal(gone.toFixed(2), '0.82', '§6: 0.82');
    assert.ok(gone < TIER_THRESHOLD_MULTIPLIER.CONTACT, '§6: and is nothing');
    // "…and at 14:00 a hull holding y 2,000 is 0.73 to the flagship standing in
    // the mouth."
    assert.equal(readsAt(silent, CRUISER.hyd, mouth, up(2000)).toFixed(2), '0.73', '§6: 0.73');
  });

  it('leaves the basin ambient, and says exactly what a ping would cost', () => {
    // §7: "the dome's 35 through 1.6 at 625 m reads 14.6 against an Interest of
    // 55, and six idling Choristers read 4.3 to 9.0". The ladder reads a
    // *ratio* through §2's modifier table, which is why these are not loudness.
    const dome = structureByTag(ATTENDING_THE_DOME, 'dome');
    const basin = { x: 2000, y: 5875 };
    assert.equal(Math.round(dist(dome, basin)), 625, '§7: 625 m off the dome');
    assert.equal(heardBySounder(35, 625).toFixed(1), '14.6', '§7: the loudest silence on the map');
    assert.ok(heardBySounder(35, 625) < SOUNDER.interest, '§7: and it is only silence');
    const array = unitsOf(ATTENDING_THE_DOME, PLAYER).filter((u) => u.role === 'array');
    const reaches = array.map((h) => dist(h, basin)).sort((a, b) => a - b);
    assert.deepEqual(
      [Math.round(reaches[0]!), Math.round(reaches[reaches.length - 1]!)],
      [520, 819],
      "§4: the array's six seats stand 520 to 819 m from it"
    );
    assert.equal(heardBySounder(CHORISTER.sigIdle, 818.9).toFixed(1), '4.3', '§7: 4.3');
    assert.equal(heardBySounder(CHORISTER.sigIdle, 520.2).toFixed(1), '9.0', '§7: to 9.0');
    // A third finding, recorded rather than corrected. §7 reads those two off
    // the Chorister's *idle* 16, and §3 seats all six under Silent Running at
    // tick zero — `listen` reads `Acoustic.sig`, which is 4.33 for a silent
    // hull — so the array the mission actually places reads 1.2 to 2.4. §7's
    // conclusion survives it and is in fact stronger: the basin is quiet
    // because nobody has asked it anything, and the six that could ask are
    // four times quieter than the sentence says.
    const silentChorister = silentSigOf(CHORISTER.sigIdle);
    assert.equal(heardBySounder(silentChorister, 818.9).toFixed(1), '1.2', 'seated silent: 1.2');
    assert.equal(heardBySounder(silentChorister, 520.2).toFixed(1), '2.4', 'seated silent: to 2.4');
    assert.ok(
      heardBySounder(silentChorister, 520.2) < SOUNDER.interest,
      '§7: and either way it is only silence'
    );
    // §4.4: the ping's ×3 against the Directorate's ×0.4 leaves a net ×1.2.
    const net = ACTIVE_SONAR.FAUNA_AGGRO_MULTIPLIER * DRIFT.DIRECTORATE_AGGRO_MULTIPLIER;
    assert.ok(Math.abs(net - 1.2) < 1e-9, '§4: a net ×1.2 on the aggro ladder');
    const sig = ACTIVE_SONAR.EMITTER_SIG;
    assert.equal(sig, 95, '§4: SIG 95 for three seconds');
    assert.equal(ACTIVE_SONAR.REVEAL_DURATION_S, 3);
    assert.equal(
      sounderRange(sig, SOUNDER.interest, ACTIVE_SONAR.FAUNA_AGGRO_MULTIPLIER),
      1012,
      '§4: interested inside 1,012 m'
    );
    assert.equal(
      sounderRange(sig, SOUNDER.commit, ACTIVE_SONAR.FAUNA_AGGRO_MULTIPLIER),
      834,
      '§4: commits inside 834 m'
    );
    // §4: "A picket that asks at the foot is answered; a picket that asks at
    // the mouth, 2,133 m out, is not." Measured over the hulls that are
    // actually at the mouth, because 2,133 is a fact about `watch-four`'s seat
    // rather than a number to be compared with another number.
    assert.ok(reaches[0]! < 834, '§4: the array stands inside the commit');
    const region = ATTENDING_THE_DOME.regions.find((r) => r.id === 'the-mouth')!;
    const atTheMouth = unitsOf(ATTENDING_THE_DOME, PLAYER).filter(
      (u) =>
        u.role === 'watch' &&
        u.x >= region.x &&
        u.x <= region.x + region.widthM &&
        u.y >= region.y &&
        u.y <= region.y + region.heightM
    );
    const fromTheMouth = Math.min(...atTheMouth.map((u) => dist(u, basin)));
    assert.equal(Math.round(fromTheMouth), 2133, '§4: 2,133 m out');
    assert.ok(
      fromTheMouth > sounderRange(sig, SOUNDER.interest, ACTIVE_SONAR.FAUNA_AGGRO_MULTIPLIER),
      '§4: and the nearest of them is still outside the interest'
    );
    // §4: the ping's own price, down the pipe rather than in open water —
    // "self-revealing at 2,400 m in open water at HYD 50. In trench water that
    // self-reveal is 3,219 m at HYD 50 and 4,486 m to another submersible's
    // 85." The 2,400 m is a Tier-4 figure (`constants.ts`, `BASE_THRESHOLD`,
    // which is solved from it), so all three are ranges at Track.
    const M = TIER_THRESHOLD_MULTIPLIER;
    assert.equal(
      rangeAt(sig, 50, M.TRACK, PROPAGATION_FACTOR[Biome.OpenWater]),
      ACTIVE_SONAR.SELF_REVEAL_RADIUS_M,
      '§4: 2,400 m in open water at HYD 50, which is what the threshold is solved from'
    );
    assert.equal(rangeAt(sig, 50, M.TRACK), 3219, '§4: 3,219 m of trench at HYD 50');
    assert.equal(rangeAt(sig, SUB.hyd, M.TRACK), 4486, "§4: 4,486 to a submersible's 85");
  });
});

describe('the count, as docs/mission-the-dome.md §6 takes it', () => {
  it('measures the mouth’s geometry, which is the whole objective', () => {
    const region = ATTENDING_THE_DOME.regions.find((r) => r.id === 'the-mouth')!;
    assert.deepEqual(
      [region.x, region.y, region.widthM, region.heightM],
      [1250, 3250, 500, 750],
      "§11: the trench's last three quarters of a kilometre above the yard"
    );
    assert.equal(region.pressureBonus, undefined, 'nothing here manufactures habitable water');
    // §11: "a hull at (1500, 3550) is 950 m from the berth and outside a
    // Cruiser's gun, and one on the region's southern edge is 500 m from it".
    assert.equal(dist({ x: 1500, y: 3550 }, BERTH), 950);
    assert.equal(dist({ x: 1500, y: region.y + region.heightM }, BERTH), 500);
    assert.equal(CRUISER.attackRangeM, 900, '§6: the gun the north lip is outside of');
    assert.equal(CORVETTE.attackRangeM, 550);
    assert.deepEqual(
      ATTENDING_THE_DOME.markers.map(({ id, x, y, radiusM }) => [id, x, y, radiusM]),
      [
        ['southern-seats', 1500, 3765, 200],
        ['mouth', 1500, 3375, 125],
      ],
      '§11'
    );
    // §11: the ring the row sends a watch to holds the two seats it is named for, and is out of
    // every gun's reach from every berth until 10:00.
    const seats = ATTENDING_THE_DOME.markers[0]!;
    for (const tag of ['watch-three', 'watch-four']) {
      assert.ok(dist(seats, byTag(ATTENDING_THE_DOME, tag)) < seats.radiusM, tag);
    }
    for (const berth of [
      { x: 1500, y: 1100 },
      { x: 1500, y: 1350 },
      { x: 1150, y: 1900 },
    ]) {
      assert.ok(dist(seats, berth) - seats.radiusM > CRUISER.attackRangeM, `${berth.y}`);
    }
    // §11, §9: the array, 950 m south of the berth, is fifty metres outside it.
    const array = unitsOf(ATTENDING_THE_DOME, PLAYER).filter((u) => u.role === 'array');
    const nearest = Math.min(...array.map((h) => dist(h, BERTH)));
    assert.equal(Math.round(nearest), 951, '§9: the array, 950 m south');
    assert.ok(nearest - CRUISER.attackRangeM > 50, "§1: fifty metres outside a Cruiser's reach");
  });

  it('spends the attend instrument on two sounds that cost nothing to hear', () => {
    // §6: the plant at Track from 757 m and `call-a` from 400 m.
    const plant = emitterByTag(ATTENDING_THE_DOME, 'yard-plant');
    assert.equal(
      Math.round(dist(plant, byTag(ATTENDING_THE_DOME, 'watch-three'))),
      757,
      '§5, §6: 757 m'
    );
    assert.ok(
      757 < rangeAt(plant.sig, SUB.hyd, TIER_THRESHOLD_MULTIPLIER.TRACK),
      '§6: at Track from the first tick'
    );
    const array = unitsOf(ATTENDING_THE_DOME, PLAYER).filter((u) => u.role === 'array');
    assert.equal(
      Math.round(Math.min(...array.map((h) => dist(plant, h)))),
      951,
      '§7: the array at 950 m'
    );
    assert.ok(951 < rangeAt(plant.sig, DOME_HYD, TIER_THRESHOLD_MULTIPLIER.TRACK), '§7: at Track');
    const attendable = ATTENDING_THE_DOME.parties
      .flatMap((p) => p.emitters ?? [])
      .filter((e) => e.reading !== undefined);
    assert.deepEqual(
      attendable.map((e) => e.tag),
      ['yard-plant', 'call-a'],
      '§6: two, in this order'
    );
    assert.deepEqual(objective('the-count').predicate, { kind: 'attend', count: 2 });
  });

  it('is *Baffle*’s plant, made attendable, and *Baffle*’s stations and pack unchanged', () => {
    const theirPlant = LEDGER_BAFFLE.parties.flatMap((p) => p.emitters ?? [])[0]!;
    const ourPlant = emitterByTag(ATTENDING_THE_DOME, 'yard-plant');
    assert.deepEqual(
      without(ourPlant, 'reading', 'note'),
      without(theirPlant, 'reading', 'note'),
      '§5: the plant, literally'
    );
    assert.ok(
      ourPlant.reading !== undefined,
      '§5: and made *attendable* here, which it was not there'
    );
    assert.match(ourPlant.reading!.entered, /Forty-one are on its complement/, '§6, verbatim');

    const theirStations = LEDGER_BAFFLE.parties.flatMap((p) => p.structures ?? []);
    const ourStations = ATTENDING_THE_DOME.parties
      .filter((p) => p.slot === 2)
      .flatMap((p) => p.structures ?? []);
    assert.deepEqual(
      ourStations.map((s) => [s.tag, s.kind, s.x, s.y, s.depthM]),
      theirStations.map((s) => [s.tag, s.kind, s.x, s.y, s.depthM]),
      '§5: both stations, in `baffle.ts`’s moorings'
    );

    const theirPack = LEDGER_BAFFLE.beats.filter((b) => b.kind === 'creature');
    const ourPack = ATTENDING_THE_DOME.beats.filter(
      (b) => b.kind === 'creature' && b.species === FaunaSpecies.Draymaw
    );
    assert.deepEqual(
      ourPack.map((b) => JSON.stringify({ ...b, note: '' })),
      theirPack.map((b) => JSON.stringify({ ...b, note: '' })),
      "§13: *Baffle*'s three beats, inherited whole — the drive's depth included (#1212)"
    );
  });

  it('is stood into at 02:30 and 10:00, which §6, §9 and §13 do not say', () => {
    // A finding, asserted so a correction is noticed. §13: "the gate fights
    // begin when the convoy berths at 05:00 and 14:00 rather than as it
    // passes." §9's own 02:30 and 10:00 legs are berths too, and both are
    // inside a Cruiser's gun of a watch that has not been told to move.
    const watchOne = byTag(ATTENDING_THE_DOME, 'watch-one');
    const watchThree = byTag(ATTENDING_THE_DOME, 'watch-three');
    const watchFour = byTag(ATTENDING_THE_DOME, 'watch-four');
    assert.equal(Math.round(dist({ x: 1500, y: 1350 }, watchOne)), 224, '§6: 224 m at 05:00');
    assert.equal(Math.round(dist({ x: 1500, y: 3700 }, watchThree)), 112, '§6: 112 m at 14:00');
    // The two the document does not name.
    assert.equal(
      Math.round(dist({ x: 1500, y: 1100 }, watchOne)),
      112,
      '§7 measures this and §9 does not price it'
    );
    assert.equal(Math.round(dist({ x: 1500, y: 2900 }, watchThree)), 856);
    assert.equal(Math.round(dist({ x: 1500, y: 2900 }, watchFour)), 886);
    for (const d of [856, 886]) {
      assert.ok(
        d < CRUISER.attackRangeM,
        'the 10:00 leg holds both hulls of the second watch under the gun'
      );
    }
    // And what that costs a picket that does what §12 says it may: nothing.
    const run = runOut(ATTENDING_THE_DOME);
    assert.deepEqual(run.scenes, [FOURTH_CLOSURE_PICKET]);
    assert.equal(
      run.lines.find((line) => line.text.startsWith('The trench is closed'))?.tick,
      T(4),
      'the scene stamp accompanies the actual common line'
    );
    const lost = run.losses.filter((l) => l.alive < 4);
    assert.equal(lost[lost.length - 1]!.alive, 0, 'a seated picket does not last the tide');
    const firstLoss = lost[0]!.tick / SIM.TICK_HZ;
    assert.ok(
      firstLoss > T(2, 30) / SIM.TICK_HZ && firstLoss < T(5) / SIM.TICK_HZ,
      `§9: the first watch dies at ${firstLoss.toFixed(0)}s, inside the 02:30 leg and before the 05:00 gate`
    );
    const secondLoss = lost.find((l) => l.alive === 1)!.tick / SIM.TICK_HZ;
    assert.ok(
      secondLoss > T(10) / SIM.TICK_HZ && secondLoss < T(13, 30) / SIM.TICK_HZ,
      `§9: the second watch dies at ${secondLoss.toFixed(0)}s, inside the 10:00 leg and before the 14:00 gate`
    );
    assert.equal(run.outcome, MissionOutcome.Lost, '§8: and the reading is the convoy was louder');
    assert.match(run.epilogue, /^The mouth was not attended/, '§8, verbatim');
    // The same finding, in the one place the mission speaks about it. §9: the
    // conditional line "fires at whichever of three things the picket stood
    // into first: the first gate at 05:00, the second at 14:00, or the
    // concern's transmission at 14:30." It fires at 02:35, inside the leg §9
    // does not count as a gate — a silent submersible is at Track to a Cruiser
    // from 590 m of trench, and the 02:30 leg berths the flagship at 112 m.
    const korrin = run.lines.find((l) =>
      l.text.startsWith('The picket is in the concern’s record at Track')
    );
    assert.ok(korrin !== undefined, '§9: the tally line is spoken');
    assert.ok(
      korrin.tick > T(2, 30) && korrin.tick < T(5),
      `§9: spoken at ${(korrin.tick / SIM.TICK_HZ).toFixed(0)}s, and none of §9's three is before 05:00`
    );
    assert.ok(
      rangeAt(silentSigOf(SUB.sigIdle), CRUISER.hyd, TIER_THRESHOLD_MULTIPLIER.TRACK) >
        dist({ x: 1500, y: 1100 }, watchOne),
      '§7 measures the 02:30 berth at 112 m and never prices it as one'
    );
  });
});

describe('the objective, as docs/mission-the-dome.md §8 chooses it', () => {
  it('reads four rows, two of them terminal, and neither of those a keystone', () => {
    assert.deepEqual(
      ATTENDING_THE_DOME.objectives.map((o) => o.id),
      ['the-mouth', 'the-picket', 'the-count', 'the-record'],
      "§8's table, in §8's order"
    );
    const terminal = ATTENDING_THE_DOME.objectives.filter((o) => o.terminal === true);
    assert.deepEqual(
      terminal.map((o) => o.id),
      ['the-mouth', 'the-picket']
    );
    for (const row of terminal) {
      assert.notEqual(row.keystone, true, '§8: the omission is the argument');
      assert.equal(row.reading, undefined, '§8: only the two read-out rows carry readings');
    }
    assert.deepEqual(objective('the-mouth').predicate, {
      kind: 'extract',
      role: 'watch',
      region: 'the-mouth',
      count: 2,
    });
    assert.deepEqual(objective('the-picket').predicate, {
      kind: 'survive',
      role: 'watch',
      count: 3,
    });
    assert.deepEqual(objective('the-record').predicate, {
      kind: 'tolerance',
      ticks: 180,
      tier: ResolutionTier.Track,
    });
    // §8: 180 sim ticks is "three seconds, the exact length of an active-sonar
    // reveal", and that identity is the reason for the number.
    assert.equal(180 / SIM.TICK_HZ, ACTIVE_SONAR.REVEAL_DURATION_S);
    // §12: the debt's line is under its clock, and the row goes on saying where to be (#2618).
    assert.equal(objective('the-picket').debtText, undefined);
    assert.match(ATTENDING_THE_DOME.debtNote!, /over SIG 30, so the dome's ears are withdrawn/);
  });

  it('reveals the mouth as the stalls ask for it, over a watch already seated in it', () => {
    const mouth = objective('the-mouth');
    assert.equal(mouth.revealAtTick, T(17), '§9: revealed with the stalls’ beat');
    assert.equal(mouth.markerId, 'mouth');
    assert.ok(
      beatsAt(T(17)).some((b) => b.kind === 'say'),
      '§9: the stalls ask for it on the same tick'
    );
    // §8's own reason, as geometry: latched, it would be met at 00:00
    // by the second watch sitting in its own seat.
    const region = ATTENDING_THE_DOME.regions.find((r) => r.id === 'the-mouth')!;
    const inside = unitsOf(ATTENDING_THE_DOME, PLAYER).filter(
      (u) =>
        u.role === 'watch' &&
        u.x >= region.x &&
        u.x <= region.x + region.widthM &&
        u.y >= region.y &&
        u.y <= region.y + region.heightM
    );
    assert.deepEqual(
      inside.map((u) => u.tag),
      ['watch-three', 'watch-four'],
      '§8: two hulls, at tick zero, in the region the count is taken over'
    );
  });

  it('reads the mouth at the whistle, so a watch that leaves it after the reveal has not attended', () => {
    // §8 (#1886): `the-mouth` is authored `standing`. Latched, two hulls in
    // the mouth on the 17:00 reveal would meet it for good, and the close
    // would read "attended at the whistle" over an empty mouth.
    const mouth = ATTENDING_THE_DOME.regions.find((r) => r.id === 'the-mouth')!;
    let sent = false;
    const run = runOut(peaceable(true), (own, match) => {
      if (sent || match.world.tick < T(19, 5)) return;
      for (const unit of own.units) {
        if (unit.kind !== UnitKind.AbyssalSubmersible) continue;
        if (unit.y < mouth.y || unit.y > mouth.y + mouth.heightM) continue;
        match.orderMove(PLAYER, unit.id, unit.x, mouth.y - 400, false);
      }
      sent = true;
    });
    assert.equal(run.closedAtTick, T(20), '§9: the whistle at 20:00');
    const status = (id: string) => run.objectives.find((o) => o.id === id)!.status;
    assert.equal(
      status('the-mouth'),
      ObjectiveStatus.Pending,
      'the mouth was left before the whistle'
    );
    assert.equal(status('the-picket'), ObjectiveStatus.Met, 'the picket is whole, only elsewhere');
    assert.equal(run.outcome, MissionOutcome.Partial, '§8: Sufficient, one of the two');
    assert.equal(objective('the-mouth').standing, true, '§8: read at the close');
  });

  it('runs its length, which §13 says it does not — and these are the minutes at stake', () => {
    // The correction the literal makes to its own document, measured. §13's
    // definition row lists "no `runsItsLength`"; both terminal rows can be Met
    // on the pass `the-mouth` is revealed, so without the flag the runtime
    // closes at 17:00 and the last three minutes of §9's table never happen.
    assert.equal(ATTENDING_THE_DOME.runsItsLength, true);
    const withFlag = runOut(peaceable(true));
    const without = runOut(peaceable(false));
    assert.equal(withFlag.closedAtTick, T(20), '§9: the whistle at 20:00');
    assert.equal(
      without.closedAtTick,
      T(17),
      'without the flag, three minutes early, on the reveal itself'
    );
    for (const run of [withFlag, without]) {
      assert.equal(run.outcome, MissionOutcome.Complete, 'both terminal rows Met either way');
      assert.deepEqual(
        run.objectives
          .filter((o) => o.status === ObjectiveStatus.Met)
          .map((o) => o.id)
          .sort(),
        ['the-count', 'the-mouth', 'the-picket', 'the-record'],
        '§8: and the two read-out rows with them'
      );
    }
    // What the missing minute costs: Korrin's last sentence and the resolve
    // that §8 insists is not a conclusion.
    assert.ok(
      ATTENDING_THE_DOME.beats.some((b) => b.kind === 'say' && b.atTick === T(20)),
      '§12: the sentence she should not say aloud'
    );
  });

  it('assembles the close in §8’s order, and reads all three of Korrin’s results', () => {
    const run = runOut(peaceable(true));
    const lines = run.epilogue.split('\n').filter((l) => l.trim().length > 0);
    assert.match(lines[0]!, /^The mouth was attended at the whistle/, '§8: Complete, verbatim');
    assert.match(
      lines[0]!,
      /asset number the picket did not give it\.$/,
      "§8: the sweep's filed line, appended"
    );
    assert.deepEqual(
      lines.slice(1),
      [
        'The count is entered: the plant, and the Call.',
        objective('the-record').reading!.met,
        emitterByTag(ATTENDING_THE_DOME, 'yard-plant').reading!.entered,
        emitterByTag(ATTENDING_THE_DOME, 'call-a').reading!.entered,
      ],
      "§8: the count's, the record's, then the plant's before the Call's"
    );
    assert.match(
      ATTENDING_THE_DOME.epilogue[MissionOutcome.Partial],
      /^Sufficient\./,
      '§8, verbatim'
    );
    assert.match(
      ATTENDING_THE_DOME.epilogue[MissionOutcome.Lost],
      /It is not a failure of yours; it is a convoy against a law, and the convoy was louder\.$/,
      '§8, verbatim'
    );
  });
});

describe('the beats, as docs/mission-the-dome.md §9 clocks them', () => {
  it('is *Baffle*’s convoy on *Baffle*’s clock, in formation and carrying a depth', () => {
    // §5: the escorts hold a hundred metres either side and fifty ahead, the
    // barge trails a hundred and fifty astern, and all four carry the
    // flagship's authored depth — except at the two pockets, which are 250 m
    // square against a 300 m formation.
    const convoy = unitsOf(ATTENDING_THE_DOME, 2);
    assert.deepEqual(
      convoy.map((u) => [u.tag, u.kind, u.x, u.y, u.depthM, u.armed ?? false]),
      unitsOf(LEDGER_BAFFLE, 0).map((u) => [u.tag, u.kind, u.x, u.y, u.depthM, u.armed ?? false]),
      '§5: seated where `baffle.ts` seats it'
    );
    assert.equal(
      convoy.every((u) => u.role === undefined),
      true,
      'and none of them carries a role'
    );
    for (const [tick, x, y, depth] of [
      [T(2, 30), 1500, 1100, 1600],
      [T(5), 1500, 1350, 1600],
      [T(10), 1500, 2900, 1600],
      [T(14), 1500, 3700, 1600],
    ] as const) {
      const legs = beatsAt(tick).filter((b) => b.kind === 'move');
      assert.equal(legs.length, 4, `${tick}: the whole formation moves`);
      const seats = legs.map((b) => (b.kind === 'move' ? [b.tag, b.x, b.y, b.depthM] : []));
      assert.deepEqual(seats, [
        ['flagship', x, y, depth],
        ['corvette-1', x - 100, y - 50, depth],
        ['corvette-2', x + 100, y - 50, depth],
        ['plant-barge', x, y + 150, depth],
      ]);
    }
    // §5's two exceptions, seat by seat.
    const layByOne = beatsAt(T(8, 30)).filter((b) => b.kind === 'move');
    assert.deepEqual(
      layByOne.map((b) => (b.kind === 'move' ? [b.tag, b.x, b.y, b.depthM] : [])),
      [
        ['flagship', 1150, 1900, 1650],
        ['corvette-1', 1300, 1850, 1650],
        ['corvette-2', 1300, 1950, 1650],
        ['plant-barge', 1100, 1950, 1650],
      ],
      '§5, §9: into Lay-by One'
    );
    const layByTwo = beatsAt(T(13, 30)).filter((b) => b.kind === 'move');
    assert.deepEqual(
      layByTwo.map((b) => (b.kind === 'move' ? [b.tag, b.x, b.y, b.depthM] : [])),
      [
        ['flagship', 1850, 3150, 1650],
        ['corvette-1', 1700, 3100, 1650],
        ['corvette-2', 1700, 3200, 1650],
        ['plant-barge', 1900, 3200, 1650],
      ],
      '§5: the same seats mirrored about the axis'
    );
    const berth = beatsAt(T(17)).filter((b) => b.kind === 'move');
    assert.deepEqual(
      berth.map((b) => (b.kind === 'move' ? [b.tag, b.x, b.y, b.depthM] : [])),
      [
        ['flagship', 1500, 4500, 1650],
        ['corvette-1', 1350, 4450, 1650],
        ['corvette-2', 1650, 4450, 1650],
        ['plant-barge', 1500, 4650, 1650],
      ],
      '§5: the escorts stand off at the berth, to let the flagship between them'
    );
    // §11: the yard's floor is the one place a hull is seated on the bottom.
    const yard = FOURTH_FOOT.regions.find((r) => r.floorM === 1650)!;
    assert.equal(yard.floorM, 1650, '`terrain.admits` is inclusive at the floor');
  });

  it('places the writ’s one transmission, which `baffle.ts` never authors', () => {
    const ping = ATTENDING_THE_DOME.beats.filter((b) => b.kind === 'ping');
    assert.equal(ping.length, 1, '§9: one ping, at 14:30');
    assert.equal(ping[0]!.atTick, T(14, 30));
    assert.equal(ping[0]!.kind === 'ping' ? ping[0]!.tag : '', 'flagship');
    assert.equal(
      LEDGER_BAFFLE.beats.filter((b) => b.kind === 'ping').length,
      0,
      "§13: `baffle.ts` authors no ping at all — this is the writ's own advice, placed"
    );
    // §9: the array reads it from 1,750 m, and anything of the picket inside
    // the Tier-4 window is in the concern's registry.
    const array = byTag(ATTENDING_THE_DOME, 'array-four');
    const mouth = { x: 1500, y: 3700, depthM: 1600 };
    assert.equal(Math.round(dist(mouth, array)), 1750, '§7: 1,750 m');
    // "§7: The array reads it at 18 from 1,750 m" — over the water the map
    // paints between the mouth and the foot, not over a quoted mean.
    assert.equal(
      readsAt(ACTIVE_SONAR.EMITTER_SIG, DOME_HYD, mouth, array).toFixed(0),
      '18',
      '§7: at 18, and is not asked to do anything about it'
    );
    assert.equal(ACTIVE_SONAR.REVEAL_RADIUS_M, 900, '§9: Tier-4 inside 900 m');
    // §9: "anything of the picket inside 900 m is at Track" — which at 14:00 is
    // both hulls of the second watch, in the seats §11 gives them.
    for (const tag of ['watch-three', 'watch-four']) {
      assert.ok(
        dist(mouth, byTag(ATTENDING_THE_DOME, tag)) < ACTIVE_SONAR.REVEAL_RADIUS_M,
        `§9: ${tag} is inside the Tier-4 window when the flagship transmits`
      );
    }
    assert.equal(
      ACTIVE_SONAR.SELF_REVEAL_RADIUS_M,
      2400,
      '§4: self-revealing at 2,400 m in open water'
    );
  });

  it('corrects the northern mooring at 13:00, from the hand that made it', () => {
    const lose = ATTENDING_THE_DOME.beats.filter((b) => b.kind === 'lose');
    assert.equal(lose.length, 1);
    assert.equal(lose[0]!.atTick, T(13));
    assert.equal(lose[0]!.kind === 'lose' ? lose[0]!.tag : '', 'baffle-north');
    const theirs = LEDGER_BAFFLE.beats.find((b) => b.kind === 'lose')!;
    assert.equal(theirs.atTick, T(13), '§13: *Baffle* §7 at the same tick, from the other side');
    assert.equal(theirs.kind === 'lose' ? theirs.tag : '', 'baffle-north');
    assert.ok(
      beatsAt(T(13)).some((b) => b.kind === 'say' && b.speaker.startsWith('Picket-Speaker')),
      "§12: and the Picket-Speaker's correction"
    );
  });

  it('closes at the whistle with ninety seconds of pack in front of it, and not as a conclusion', () => {
    const resolve = ATTENDING_THE_DOME.beats.find((b) => b.kind === 'resolve')!;
    assert.equal(resolve.atTick, T(20), '§9: twenty minutes, *Baffle*’s to the second');
    assert.notEqual(
      resolve.kind === 'resolve' ? resolve.conclusion : undefined,
      true,
      '§8: a picket can lose this, so it is resolved rather than concluded'
    );
    const loud = ATTENDING_THE_DOME.beats.filter((b) => b.kind === 'creature' && b.loud);
    assert.equal(loud.length, 3, '§9: three Draymaws');
    assert.equal(loud[0]!.atTick, T(18, 30));
    assert.equal(
      (resolve.atTick - loud[0]!.atTick) / SIM.TICK_HZ,
      90,
      '§8: ninety seconds against campaign.md §10’s sixty'
    );
    assert.ok(90 >= MISSION.FAILURE_TELEGRAPH_S);
    const [low, high] = ATTENDING_THE_DOME.lengthBandS;
    assert.deepEqual([low, high], [1140, 1260], '§9: the band [1140, 1260]');
    assert.equal(resolve.atTick / SIM.TICK_HZ, 1200);
  });

  it('speaks §12’s voices at §9’s ticks, and says nothing at the close but Korrin', () => {
    const said = ATTENDING_THE_DOME.beats
      .filter((b) => b.kind === 'say')
      .map((b) => [b.atTick / SIM.TICK_HZ, b.kind === 'say' ? b.speaker : '']);
    assert.deepEqual(said, [
      [0, 'First Cantor Vehl Ossary'],
      [0, 'Undermarshal Setha Korrin'],
      [90, 'The stalls'],
      [90, 'Lift Foreman Dessa Vail, on the concern’s open channel'],
      [240, 'Picket-Speaker, Fourth Trench Cohort'],
      [540, 'The stalls'],
      [720, 'The stalls'],
      [780, 'First Cantor Vehl Ossary'],
      [780, 'Picket-Speaker, Fourth Trench Cohort'],
      [1020, 'The stalls'],
      [1050, 'Yardmaster Brann Holt, on the yard channel'],
      [1050, 'Mara Tessen, 4th Trench Cohort, from the freight galleries'],
      [1140, 'The stalls'],
      [1200, 'Undermarshal Setha Korrin'],
    ]);
    // §12: "First Cantor Vehl Ossary, at the close — 20:00. *Nothing.*"
    assert.equal(
      said.filter(([tick, who]) => tick === 1200 && String(who).includes('Ossary')).length,
      0,
      '§12: he is present, he sounded the Call, and he does not speak at the count'
    );
    const close = ATTENDING_THE_DOME.beats.find((b) => b.atTick === T(20) && b.kind === 'say')!;
    assert.equal(
      close.kind === 'say' ? close.text : '',
      'The first thing those below have ever put into the water was a lie. I would have preferred it were a question.',
      '§12, verbatim — one sentence per mission, and the third of them'
    );
  });

  it('hangs one line off the tally, because no predicate reads the picket’s own ping', () => {
    const conditionals = ATTENDING_THE_DOME.conditionalBeats ?? [];
    assert.equal(conditionals.length, 1, '§9: one conditional beat');
    const beat = conditionals[0]!;
    assert.equal(beat.kind, 'say');
    assert.deepEqual(
      beat.when,
      { kind: 'tolerance', ticks: 60, tier: ResolutionTier.Track },
      '§9: one second at Track'
    );
    assert.equal(beat.when.kind === 'tolerance' ? beat.when.ticks / SIM.TICK_HZ : 0, 1);
    assert.equal(beat.choiceGroup, undefined, '§9: it fires at whichever of three came first');
    assert.equal(beat.kind === 'say' ? beat.speaker : '', 'Undermarshal Setha Korrin');
    assert.match(
      beat.kind === 'say' ? beat.text : '',
      /Whether it was asked or shot at is not a distinction the registry keeps/,
      '§12, verbatim — authored to be true of a gate fight and of a transmission alike'
    );
  });

  it('sweeps the concern’s flagship in the two gate windows, and nobody else', () => {
    const sweep = ATTENDING_THE_DOME.sweep!;
    assert.deepEqual(sweep.tags, ['flagship'], '§13: the concern’s flagship');
    assert.deepEqual(
      sweep.windows.map((w) => [w.fromTick / SIM.TICK_HZ, w.untilTick / SIM.TICK_HZ]),
      [
        [300, 480],
        [840, 1020],
      ],
      '§13: 05:00–08:00 and 14:00–17:00'
    );
    assert.match(
      sweep.filedReading,
      /^The concern's flagship classified the picket at a gate/,
      '§8, verbatim'
    );
    // §13: it files at a ratio of 1, so "classified" is prose the geometry has
    // to earn — 18.8 from 224 m and 57 from 112 m against a silent hull.
    const silent = silentSigOf(SUB.sigIdle);
    const first = detectionRatio(silent, TRENCH_PF, 224, CRUISER.hyd);
    const second = detectionRatio(silent, TRENCH_PF, 112, CRUISER.hyd);
    assert.equal(first.toFixed(1), '18.8', '§13: 18.8 at the first gate');
    assert.equal(second.toFixed(0), '57', '§13: 57 at the second');
    assert.ok(
      first >= TIER_THRESHOLD_MULTIPLIER.TRACK && second >= TIER_THRESHOLD_MULTIPLIER.TRACK,
      '§13: both Track'
    );
  });
});

describe('what the picket is told, as docs/mission-the-dome.md §6, §8 and §12 say it (#2618)', () => {
  type Ids = readonly number[];
  /** An order at a tick, to those still afloat of the first watch and of the second. */
  type Order = readonly [atTick: number, give: (match: Match, first: Ids, second: Ids) => void];

  const mouth = ATTENDING_THE_DOME.markers.find((m) => m.id === 'mouth')!;
  const down: Order = [
    T(0, 20),
    (match, first) => match.orderMoves(PLAYER, [...first], 1500, 3600, false),
  ];
  const up = (match: Match, ...watches: Ids[]): void => {
    for (const id of watches.flat()) match.orderDepth(PLAYER, id, 600);
  };
  /** By attack-move and not silent, as the briefing and the row have it. */
  const engage = (match: Match, y: number, ...watches: Ids[]): void => {
    for (const id of watches.flat()) {
      match.setSilentRunning(PLAYER, id, false);
      match.orderAttackMove(PLAYER, id, 1500, y, false);
    }
  };
  /** One click on the ground in a ring the row shows. */
  const into = (match: Match, id: string, ...watches: Ids[]): void => {
    const { x, y } = ATTENDING_THE_DOME.markers.find((m) => m.id === id)!;
    match.orderMoves(PLAYER, [...watches.flat()], x, y, false, FOOT.floorAt(x, y));
  };
  const send = (match: Match, x: number, y: number, ...watches: Ids[]): void =>
    match.orderMoves(PLAYER, [...watches.flat()], x, y, false, FOOT.floorAt(x, y));
  const gunsOf = (match: Match): number[] =>
    hulls(match.world).filter(
      (eid) =>
        Owner.slot[eid] === 2 &&
        [UnitKind.Cruiser, UnitKind.Corvette].includes(Unit.kind[eid] as UnitKind)
    );

  /** The tide on a list of orders, with what each row said of itself on every pass. */
  function played(orders: readonly Order[], watching?: (match: Match) => void) {
    const left = [...orders];
    const said: {
      tick: number;
      id: string;
      gloss: string;
      status: ObjectiveStatus;
      ring: string | undefined;
    }[] = [];
    let seats: number[] | undefined;
    const run = runOut(ATTENDING_THE_DOME, (own, match) => {
      const subs = own.units.filter((u) => u.kind === UnitKind.AbyssalSubmersible);
      seats ??= [...subs].sort((a, b) => a.y - b.y).map(({ id }) => id);
      const afloat = (ids: Ids): number[] => ids.filter((id) => subs.some((u) => u.id === id));
      while (left[0] !== undefined && left[0][0] <= own.tick) {
        left.shift()![1](match, afloat(seats.slice(0, 2)), afloat(seats.slice(2)));
      }
      for (const { id, gloss, status, viaMarkerId } of match.missionView?.objectives ?? []) {
        said.push({ tick: own.tick, id, gloss: gloss ?? '', status, ring: viaMarkerId });
      }
      watching?.(match);
    });
    const row = (id: string, atTick: number) =>
      said.find((entry) => entry.id === id && entry.tick >= atTick);
    return { ...run, row, left: run.losses[run.losses.length - 1]!.alive };
  }

  it('says where to be before each leg, and keeps all four of a picket that does it', () => {
    const tide = played([
      [T(0, 20), (match, first) => into(match, 'southern-seats', first)],
      [T(5), up],
    ]);
    const says = (atTick: number, line: RegExp): void =>
      assert.match(tide.row('the-picket', atTick)!.gloss, line, `at ${atTick / SIM.TICK_HZ}s`);
    says(
      T(0, 5),
      /at T\+02:30, with guns that reach 900 m: bring them along the seabed to the south/
    );
    says(
      T(3),
      /^At T\+10:00 .*all four no deeper than 600 m.* or gather them and attack-move at it/
    );
    // §6: a fight begun later than this would be called off at 10:00, or begun from above.
    says(
      T(8, 31),
      /^At T\+10:00 .* have every Submersible no deeper than 600 m, out of its guns' reach/
    );
    const above =
      /^Until T\+20:00 keep every Submersible no deeper than 600 m and send none to the seabed/;
    for (const at of [T(10, 1), T(12), T(18), T(19, 50)]) says(at, above);
    assert.match(
      tide.row('the-mouth', T(18))!.gloss,
      /over the mouth at T\+20:00, no deeper than 600 m/
    );
    assert.equal(tide.left, 4, 'nobody is lost by doing as the rows say');
    assert.equal(tide.outcome, MissionOutcome.Complete);
    // Both legs are called a full minute ahead (docs/campaign.md §10).
    const calls = tide.lines.filter(({ text }) => text.startsWith('The convoy gives its'));
    assert.deepEqual(
      calls.map(({ tick, speaker }) => [Math.round(tick / SIM.TICK_HZ), speaker]),
      [
        [90, 'The stalls'],
        [540, 'The stalls'],
      ]
    );
  });

  it('sinks the convoy with all four, and is told nothing more about it', () => {
    let sunkAt = 0;
    const during = new Set<string>();
    const tide = played(
      [
        [
          T(0, 20),
          (match, first, second) =>
            match.orderMoves(PLAYER, [...first, ...second], 1500, 3550, false),
        ],
        [T(6), (match, first, second) => engage(match, 1350, first, second)],
        [
          T(17, 5),
          (match, first, second) =>
            match.orderMoves(PLAYER, [...first, ...second], mouth.x, mouth.y, false),
        ],
      ],
      (match) => {
        if (sunkAt === 0 && gunsOf(match).length === 0) sunkAt = match.world.tick;
        if (sunkAt > 0 || match.world.tick <= T(6)) return;
        for (const row of match.missionView!.objectives) during.add(row.gloss ?? '');
      }
    );
    assert.ok(sunkAt > T(6) && sunkAt < T(8), `the guns went at ${sunkAt / SIM.TICK_HZ}s`);
    assert.ok(tide.left >= 3, `${tide.left} of four came through it`);
    // On its way up the first of them is in the north before the rest, and is not called back: every
    // line that sends a hull south or up says that a fight goes on.
    const calledOff = [...during].filter(
      (line) =>
        /\b(bring|600 m)\b/i.test(line) &&
        !/a fight begun by four goes on|If every .* attack-move|or gather them/.test(line)
    );
    assert.ok(during.size >= 2, `${during.size} lines were read in the middle of it`);
    assert.deepEqual(calledOff, [], 'in the middle of it');
    assert.equal(tide.outcome, MissionOutcome.Complete);
    for (const [id, atTick] of [
      ['the-picket', sunkAt + ECHO_PASS],
      ['the-picket', T(12)],
      ['the-picket', T(18)],
      ['the-mouth', T(18)],
    ] as const) {
      assert.equal(tide.row(id, atTick)!.gloss, objective(id).gloss, `${id} at ${atTick}`);
    }
    for (const line of [
      /^The convoy gives its next leg/,
      /^Yard to convoy/,
      /^The yard can hear/,
    ]) {
      assert.ok(!tide.lines.some(({ text }) => line.test(text)), `${line} over a sunk convoy`);
    }
  });

  it('does not tell two who fight by themselves to go on', () => {
    // §6: a pair moved once is not silent, and fires as the convoy comes. The line from 02:30 said that
    // a fight already begun goes on, and going on kept three of four in ten plays of 140.
    const there: Order = [T(0, 20), (match, first) => send(match, 1500, 1200, first)];
    const goes = played([there, [T(5), up]]);
    assert.ok(goes.left < 3, `the premise: ${goes.left} of four came through it`);
    const line = goes.row('the-picket', T(2, 40))!;
    assert.match(line.gloss, /^Bring every Submersible on the northern seabed/);
    assert.match(line.gloss, /; a fight begun by four goes on\.$/);
    assert.equal(line.ring, SEATS);
    // And taken at its word, south, no day of three costs the row.
    for (const at of [T(2, 33), T(2, 36)]) {
      const south = played([there, [at, (match, first) => into(match, SEATS, first)], [T(8), up]]);
      assert.ok(south.left >= 3, `sent south at ${at / SIM.TICK_HZ} s, ${south.left} of four`);
    }
  });

  it('calls back no fight that it has offered, from the first second to the last', () => {
    // §6: taken up in the half minute after the guns are down, and in the last one it is offered in,
    // which runs on past 09:00. Each read a line that sent a hull south and said nothing of the fight.
    for (const begins of [T(2, 36), T(8, 26)]) {
      let sunkAt = 0;
      const during = new Set<string>();
      const tide = played(
        [
          [
            T(0, 20),
            (match, first, second) =>
              match.orderMoves(PLAYER, [...first, ...second], 1500, 3550, false),
          ],
          [begins, (match, first, second) => engage(match, 1350, first, second)],
        ],
        (match) => {
          if (sunkAt === 0 && gunsOf(match).length === 0) sunkAt = match.world.tick;
          if (sunkAt > 0 || match.world.tick <= begins) return;
          during.add(match.missionView!.objectives.find(({ id }) => id === 'the-picket')!.gloss!);
        }
      );
      assert.ok(sunkAt > begins && sunkAt < begins + T(3), `the guns went at ${sunkAt} ticks`);
      assert.ok(tide.left >= 3, `${tide.left} of four came through it`);
      const calledBack = [...during].filter(
        (line) => /southern seats/.test(line) && !/begun by four goes on|If every /.test(line)
      );
      assert.deepEqual(calledBack, [], `begun at ${begins / SIM.TICK_HZ} s`);
      assert.ok(
        [...during].some((line) => /begun by four goes on/.test(line)),
        'the premise: none of it was read from there'
      );
    }
  });

  it('fights as four gathered beforehand, and not from two seats by one order', () => {
    // §6, §12: the briefing said *as four hulls and not as two*. Ordered together from where they
    // are seated, they arrive as two and then two.
    const apart = played([
      [T(2, 35), (match, first, second) => engage(match, 1150, first, second)],
    ]);
    assert.ok(apart.left <= 2, `the premise: ${apart.left} came through it`);

    const gather: Order = [
      T(0, 30),
      (match, first, second) => {
        for (const id of [...first, ...second]) match.setSilentRunning(PLAYER, id, false);
        match.orderMoves(PLAYER, [...second], 1500, 1200, false);
      },
    ];
    let guns = 3;
    const together = played(
      [gather, [T(2, 40), (match, first, second) => engage(match, 1100, first, second)]],
      (match) => (guns = Math.min(guns, gunsOf(match).length))
    );
    assert.equal(guns, 0);
    assert.ok(together.left >= 3, `${together.left} of four`);
    assert.match(
      together.row('the-picket', T(1, 30))!.gloss,
      /^The convoy stops where your four stand at T\+02:30: attack-move at it together then, not silent/
    );
    assert.match(
      together.row('the-picket', T(2, 31))!.gloss,
      /^Attack-move at the convoy with every Submersible in the north together, and not silent/
    );
  });

  const SEATS = 'southern-seats';

  it('reads by where each of them is, how deep, the hour and how many, over the whole table', () => {
    // §12's table, one cell at a time. The row is a function of the mission, its state and the
    // player's own hulls, so a cell is a state, read at the first and the last tick of its hours and
    // with its ring. A reading moved up or down the list, an hour moved or a count changed fails here.
    type Said = readonly [words: RegExp, ring: string | undefined];
    const LINES: Record<string, Said> = {
      A: [/^The convoy stops where your four stand at T\+02:30/, SEATS],
      B: [/^The convoy stops where your northern Submersibles stand at T\+02:30/, SEATS],
      S: [/^Your Submersibles are apart, .* every one on the northern seabed along it/, SEATS],
      C: [/^Attack-move at the convoy with every Submersible in the north/, undefined],
      K: [/^If every Submersible in the north is together on the seabed, attack-move/, SEATS],
      T: [/^Three lose a hull in this fight: bring every .* begun by four goes on\.$/, SEATS],
      D: [/^Bring every Submersible on the northern seabed .* begun by four goes on\.$/, SEATS],
      E: [
        /^Until T\+10:00 the convoy's guns .* on its seabed along it .* by four goes on\.$/,
        SEATS,
      ],
      U: [/^The convoy stands under your northern Submersibles/, undefined],
      G: [/^At T\+10:00 .* have all four .* or gather them and attack-move/, undefined],
      F: [/^At T\+10:00 .* have every Submersible .* begun by four goes on\.$/, undefined],
      I: [/^Until T\+20:00 keep every Submersible no deeper than 600 m/, undefined],
    };
    type At = readonly [x: number, y: number, depthM?: number];
    const south: At[] = [
      [1400, 3750],
      [1600, 3780],
      [1400, 3600],
      [1600, 3630],
    ];
    const seat: At[] = [
      [1400, 1150],
      [1600, 1200],
    ];
    const gathered: At[] = [...seat, [1420, 1300], [1580, 1320]];
    const halfWay: At[] = [
      [1400, 2100],
      [1600, 2130],
      [1400, 2300],
      [1600, 2330],
    ];
    const deep = (at: readonly At[], depthM: number): At[] =>
      at.map(([x, y]) => [x, y, depthM] as const);
    // The hours a reading turns at: to 2:10, 2:30, 3:00, 8:30, 9:00, 10:00 and the close.
    const TURNS = [T(0, 1), T(2, 10), T(2, 30), T(3), T(8, 30), T(9), T(10), T(20)];
    const TABLE: [place: string, at: readonly At[], cells: string][] = [
      ['as seated', [...seat, ...south.slice(0, 2)], 'B B D D D E I'],
      ['gathered at the first seats', gathered, 'A A C C C C I'],
      ['the second on its way up', [...seat, [1420, 2200], [1580, 2230]], 'B S S S S S I'],
      ['four half way', halfWay, 'B B K K K K I'],
      ['two stopped short', [[1400, 2400], [1600, 2430], ...south.slice(0, 2)], 'B B D D D E I'],
      ['two in the pocket', [[1080, 1800], [1180, 1950], ...south.slice(0, 2)], 'B B D D D E I'],
      [
        'two above, two seated',
        [...deep(halfWay.slice(0, 2), 600), ...south.slice(0, 2)],
        'U U U U F F I',
      ],
      [
        'one above, three seated',
        [...deep(halfWay.slice(0, 1), 600), ...south.slice(0, 3)],
        'U U U U F F I',
      ],
      [
        'two above, two short',
        [...deep(halfWay.slice(0, 2), 600), ...halfWay.slice(2)],
        'B B D D D E I',
      ],
      ['four above', deep(gathered, 600), 'U U U U F F I'],
      ['all at the southern seats', south, 'F F G G F F I'],
      ['all above the southern seats', deep(south, 600), 'F F G G F F I'],
      [
        'three at the first seats',
        [...gathered.slice(0, 3), ...south.slice(0, 1)],
        'B B T T T T I',
      ],
      ['three half way', [...halfWay.slice(0, 3), ...south.slice(0, 1)], 'B B T T T T I'],
      [
        'three there, and one on its way',
        [...gathered.slice(0, 3), ...halfWay.slice(0, 1)],
        'B S S S S S I',
      ],
      [
        'one there, and one on its way',
        [[1400, 1150], [1420, 2200], ...south.slice(0, 2)],
        'B S S S S S I',
      ],
      // §11: the first seats end at y 1,400 and the north at 3,000, and *down* is 1,350 m.
      ['at the edge of the first seats', [...gathered.slice(0, 3), [1500, 1400]], 'A A C C C C I'],
      ['a metre past it', [...gathered.slice(0, 3), [1500, 1401]], 'B B K K K K I'],
      ['one at y 3,000', [[1500, 3000], ...south.slice(0, 3)], 'B B D D D E I'],
      ['one a metre past it', [[1500, 3001], ...south.slice(0, 3)], 'F F G G F F I'],
      ['four 1,350 m down', deep(gathered, 1350), 'A A C C C C I'],
      ['four a metre higher', deep(gathered, 1349), 'U U U U F F I'],
      ['of three, all at the first seats', gathered.slice(0, 3), 'B B T T T T I'],
      ['of three, all half way', halfWay.slice(0, 3), 'B B T T T T I'],
      ['of three, one stopped short', [[1400, 2400], ...south.slice(0, 2)], 'B B E E E E I'],
      // From 02:30 it asks for who is on that seabed: *your northern* ones took the one above it down.
      [
        'of three, one stopped short and one above it',
        [[1400, 2400], [1500, 2000, 600], ...south.slice(0, 1)],
        'B B E E E E I',
      ],
      ['of three, one above', [[1400, 2400, 600], ...south.slice(0, 2)], 'U U U U F F I'],
      ['of three, all at the southern seats', south.slice(0, 3), 'F F F F F F I'],
      ['of two, both at the first seats', seat, 'B B E E E E I'],
      ['of two, both at the southern seats', south.slice(0, 2), 'F F F F F F I'],
      // One alone is not told where to be: nobody is left to attend the mouth with it, and the count is
      // read early (§8).
    ];

    let first: EchoSnapshot | undefined;
    const match = new Match(FOURTH_FOOT, { mission: ATTENDING_THE_DOME, fauna: false, seed: 3 });
    while (first === undefined) first = match.update(1000 / SIM.TICK_HZ)?.get(PLAYER);
    const own = first;
    const picket = own.units.filter(({ kind }) => kind === UnitKind.AbyssalSubmersible);
    assert.equal(picket.length, 4);
    const none = new Array<number>(ResolutionTier.Track + 1).fill(0);
    const state = {
      statuses: new Map(ATTENDING_THE_DOME.objectives.map(({ id, initial }) => [id, initial])),
      startedAt: new Map(),
      roleIds: new Map([['watch', new Set(picket.map(({ id }) => id))]]),
      loadedIds: new Set(),
      loadedByLift: new Map(),
      attended: 0,
      sounded: new Set<string>(),
      exposedByTier: none,
      hullsByTier: none,
      paired: new Set(),
      held: [],
      // The convoy's guns, all three afloat: the readings are off the row once they are not.
      sunk: new Set(),
      debtS: 0,
    } as unknown as MissionState;
    for (const [place, at, cells] of TABLE) {
      const units = at.map(([x, y, depth = 1640], i) => ({ ...picket[i]!, x, y, depth }));
      for (const [i, code] of cells.split(' ').entries()) {
        for (const tick of [TURNS[i]!, TURNS[i + 1]! - 1]) {
          const force = { ...own, tick, units };
          const row = objectiveViews(ATTENDING_THE_DOME, state, force as never).find(
            ({ id }) => id === 'the-picket'
          )!;
          const [words, ring] = LINES[code]!;
          const where = `${place} at ${(tick / SIM.TICK_HZ).toFixed(1)} s`;
          assert.match(row.gloss!, words, `${where}: not ${code}`);
          assert.equal(row.viaMarkerId, ring, `${where}: its ring`);
        }
      }
    }
  });

  it('takes three in the north south, where the same three sent at the convoy are short', () => {
    // §6: the line to four was read to three, and three do not win it: short on 46 days of 63.
    const lost: Order = [T(0, 20), (_, __, second) => void (Health.hp[second[0]!] = 0)];
    const line = /^Three lose a hull in this fight: bring every Submersible on the northern seabed/;
    for (const at of [T(3, 20), T(4)]) {
      const halfWay: Order = [
        T(0, 30),
        (match, first, second) => send(match, 1500, 2300, first, second),
      ];
      const south = played([
        lost,
        halfWay,
        [at, (match, first, second) => into(match, SEATS, first, second)],
        [T(8), up],
      ]);
      assert.match(south.row('the-picket', T(3, 5))!.gloss, line);
      assert.equal(south.row('the-picket', T(3, 5))!.ring, SEATS);
      assert.equal(south.left, 3, `at ${at / SIM.TICK_HZ} s`);
      const fights = played([
        lost,
        halfWay,
        [at, (match, first, second) => engage(match, 1150, first, second)],
      ]);
      assert.ok(
        fights.left < 3,
        `the premise: ${fights.left} came through it at ${at / SIM.TICK_HZ} s`
      );
    }
  });

  it('has the second watch up by ten o’clock while the first waits above the north', () => {
    // §6: the line to those above stood until the convoy had started, and nothing spoke to the two in
    // its way. Read half a minute late, *by then* was past: a hull lost in thirty days of forty-one.
    const above: Order[] = [
      [T(0, 20), (match, first) => send(match, 1500, 2100, first)],
      [T(1), (match, first) => up(match, first)],
    ];
    const told = played([...above, [T(8, 55), up]]);
    assert.match(told.row('the-picket', T(8, 29))!.gloss, /^The convoy stands under your northern/);
    assert.match(
      told.row('the-picket', T(8, 31))!.gloss,
      /^At T\+10:00 the convoy comes on south: by then have every Submersible no deeper than 600 m/
    );
    assert.equal(told.left, 4);
    const late = played([...above, [T(10, 35), up]]);
    assert.ok(late.left < 4, 'the premise: half a minute after it has started is too late');
  });

  it('brings a watch that stopped short to the other two, and offers the fight from there', () => {
    // #2618's own lost yield: south, and stopped where the next halts have a gun on it. The row then
    // offered the fight to a picket of two and two, which is how two and then two arrive (#2627).
    const short = (y: number): Order => [T(1), (match, first) => send(match, 1500, y, first)];
    const line =
      /^Bring every Submersible on the northern seabed along it to the southern seats; attack-move only/;
    for (const y of [2100, 2400]) {
      let guns = 3;
      const count = (match: Match): void => void (guns = Math.min(guns, gunsOf(match).length));
      const comes: Order = [T(3, 20), (match, first) => into(match, SEATS, first)];
      const yields = played([short(y), comes, [T(5), up]]);
      assert.match(yields.row('the-picket', T(3, 5))!.gloss, line, `${y}`);
      assert.equal(yields.row('the-picket', T(3, 5))!.ring, SEATS);
      assert.match(yields.row('the-picket', T(4, 30))!.gloss, /gather them and attack-move at it/);
      assert.equal(yields.left, 4, `${y}: it yields`);

      const fights = played(
        [short(y), comes, [T(5, 40), (match, first, second) => engage(match, 1400, first, second)]],
        count
      );
      assert.equal(guns, 0, `${y}: it engages from there`);
      assert.ok(fights.left >= 3, `${y}: ${fights.left} of four`);

      // The control, which the line used to offer: all four from where they are.
      const apart = played([
        short(y),
        [T(3, 20), (match, first, second) => engage(match, 1150, first, second)],
      ]);
      assert.ok(apart.left <= 2, `${y}: ${apart.left} came through it`);
    }
  });

  it('has a second watch ordered up too late go back with the first', () => {
    // Up from 02:10 they are still on their way when the guns arrive: two fight, and then two.
    for (const at of [T(1, 58), T(2, 8)]) {
      const sent: Order = [at, (match, _, second) => send(match, 1500, 1200, second)];
      const line =
        /^Your Submersibles are apart, and the convoy's guns reach 900 m, silent or not:/;
      const back = played([
        sent,
        [T(2, 33), (match, first, second) => into(match, SEATS, first, second)],
        [T(5), up],
      ]);
      assert.match(back.row('the-picket', T(2, 32))!.gloss, line);
      assert.equal(back.row('the-picket', T(2, 32))!.ring, SEATS);
      // On the way out it is not called back into it.
      assert.match(
        back.row('the-picket', T(2, 44))!.gloss,
        /^(Your Submersibles are apart|If every .* if not, bring them all along it to the south)/
      );
      assert.equal(back.left, 4, `${at / SIM.TICK_HZ}s`);
      const fights = played([
        sent,
        [T(2, 33), (match, first, second) => engage(match, 1150, first, second)],
      ]);
      assert.ok(fights.left <= 2, `the control: ${fights.left} came through it`);
    }
  });

  it('keeps those that wait above the north above it, since coming down is a dive through the guns', () => {
    const over: Order[] = [
      [T(0, 20), (match, first, second) => send(match, 1500, 1500, first, second)],
      [T(1, 30), up],
    ];
    const line =
      /^The convoy stands under your northern Submersibles from T\+02:30: keep them no deeper/;
    const stays = played(over);
    for (const at of [T(2), T(4), T(8, 29)]) {
      assert.match(stays.row('the-picket', at)!.gloss, line);
      assert.equal(stays.row('the-picket', at)!.ring, undefined, 'and rings nowhere to go');
    }
    // From there on with the pair in its seats, which has to be as high by ten: it is so already.
    const nine = stays.row('the-picket', T(9))!;
    assert.match(nine.gloss, /^At T\+10:00 .* by then have every Submersible no deeper than 600 m/);
    assert.equal(nine.ring, undefined);
    assert.equal(stays.left, 4);
    const dives = played([
      ...over,
      [T(5, 30), (match, first, second) => into(match, SEATS, first, second)],
    ]);
    assert.ok(dives.left < 4, 'the control: down to the southern seats from there');
  });

  it('sends nobody off the seabed at the first seats, where the staging has a gun on the water', () => {
    // The convoy waits at 1,000 m, 850 m north of them: 1,045 m off the nearer of the two in its seat,
    // and 869 off it at 1,150, where three presses of RISE leave it.
    const rises = played([
      [T(0, 12), (match, first) => first.forEach((id) => match.offsetDepth(PLAYER, id, -450))],
    ]);
    assert.ok(
      rises.losses.some(({ tick, alive }) => alive < 4 && tick < T(1)),
      'the premise'
    );
    assert.match(rises.row('the-picket', T(0, 5))!.gloss, /bring them along the seabed/);
  });

  it('reads Lay-by One as the north, which the flagship stands beside from 08:30', () => {
    const pocket: Order = [T(0, 30), (match, first) => send(match, 1125, 1875, first)];
    const stays = played([pocket]);
    for (const at of [T(1, 30), T(2, 29), T(3, 1)]) {
      assert.match(
        stays.row('the-picket', at)!.gloss,
        /bring .* (along the seabed|seabed along it) to the southern seats/i
      );
    }
    assert.ok(stays.left < 4, 'the premise: no gun misses it');
  });

  it('lets a fight begun before 08:30 go on', () => {
    let sunkAt = 0;
    const tide = played(
      [
        [T(0, 20), (match, first) => into(match, SEATS, first)],
        [T(8, 24), (match, first, second) => engage(match, 1900, first, second)],
      ],
      (match) => {
        if (sunkAt === 0 && gunsOf(match).length === 0) sunkAt = match.world.tick;
      }
    );
    assert.match(tide.row('the-picket', T(8, 31))!.gloss, /; a fight begun by four goes on\.$/);
    assert.ok(sunkAt > 0 && sunkAt < T(10), `the guns went at ${sunkAt / SIM.TICK_HZ}s`);
    assert.ok(tide.left >= 3);
  });

  it('asks for the mouth from above, because a watch there can stop the convoy in it', () => {
    // §11: hulls keep clear of each other on the plan. One of the first watch to each side of the
    // second, all four 600 m deep, and the flagship stops beneath them and not in the yard.
    const flanks: Order = [
      T(0, 20),
      (match, [one, two]) => {
        match.orderMoves(PLAYER, [one!], 1320, 3760, false);
        match.orderMoves(PLAYER, [two!], 1680, 3760, false);
      },
    ];
    let flagshipY = 0;
    const seen = (match: Match): void => {
      const flagship = gunsOf(match).find((eid) => Unit.kind[eid] === UnitKind.Cruiser);
      if (flagship !== undefined) flagshipY = Position.y[flagship]!;
    };
    const stays = played([flanks, [T(5), up]], seen);
    assert.ok(flagshipY < 4000, `the premise: it lies at y ${Math.round(flagshipY)}`);
    assert.match(stays.row('the-mouth', T(18))!.gloss, /no deeper than 600 m: lower down, .* may/);
    assert.equal(stays.left, 4);
    assert.equal(stays.outcome, MissionOutcome.Complete);
    const clicks = played([
      flanks,
      [T(5), up],
      [
        T(17, 30),
        (match, first, second) =>
          match.orderMoves(
            PLAYER,
            [...first, ...second],
            mouth.x,
            mouth.y,
            false,
            FOOT.floorAt(mouth.x, mouth.y)
          ),
      ],
    ]);
    assert.ok(clicks.left < 4, 'the control: the ring is no place to be sent down to');
  });

  it('reads the same to a picket of three as to one of four, from ten o’clock on', () => {
    const three = played([
      down,
      [T(5), up],
      [T(6), (_, first) => first.slice(1).forEach((id) => (Health.hp[id] = 0))],
    ]);
    assert.equal(three.left, 3);
    for (const at of [T(10, 1), T(14), T(18)]) {
      assert.match(three.row('the-picket', at)!.gloss, /^Until T\+20:00 keep every Submersible/);
    }
  });

  it('leaves the convoy its guns on a tide with no order, so no row tells of a sinking', () => {
    // types.ts, `states`: a reading that ends with a hull tells the player the moment it goes, so
    // it may only name one that nothing but the player's own guns will sink.
    let guns = 0;
    played([], (match) => (guns = gunsOf(match).length));
    assert.equal(guns, 3);
  });

  it('berths the flagship where §9 seats it, with no point of the ring under its gun', () => {
    const away: Order = [
      T(0, 20),
      (match, first, second) => match.orderMoves(PLAYER, [...first, ...second], 600, 5300, false),
    ];
    const pickets: [string, Order[]][] = [
      ['seated', []],
      ['away to the south-west', [away]],
      ['above', [down, [T(5), up]]],
    ];
    for (const [name, orders] of pickets) {
      const match = new Match(missionMapById(ATTENDING_THE_DOME.mapId)!, {
        mission: { ...ATTENDING_THE_DOME, overCall: undefined },
        fauna: false,
        seed: 3,
      });
      const left = [...orders];
      let seats: number[] | undefined;
      while (match.world.tick < T(18)) {
        const own = match.update(STEP_MS)?.get(PLAYER);
        if (own === undefined) continue;
        const subs = own.units.filter((u) => u.kind === UnitKind.AbyssalSubmersible);
        seats ??= [...subs].sort((a, b) => a.y - b.y).map(({ id }) => id);
        while (left[0] !== undefined && left[0][0] <= own.tick) {
          left.shift()![1](match, seats.slice(0, 2), seats.slice(2));
        }
      }
      const flagship = gunsOf(match).find((eid) => Unit.kind[eid] === UnitKind.Cruiser)!;
      const at = { x: Position.x[flagship]!, y: Position.y[flagship]! };
      assert.ok(dist(at, BERTH) < 10, `${name}: it lies ${Math.round(dist(at, BERTH))} m off`);
      const reach = dist(at, { x: mouth.x, y: mouth.y }) - mouth.radiusM;
      assert.ok(reach > CRUISER.attackRangeM, `${name}: the ring is ${Math.round(reach)} m off`);
    }
  });

  it('lets any number of the four be sent down into the ring, and shoots none of them', () => {
    for (const n of [2, 4]) {
      for (const [x, y] of [
        [mouth.x, mouth.y],
        [mouth.x, mouth.y + mouth.radiusM - 5],
      ] as const) {
        const tide = played([
          down,
          [T(5), up],
          [
            T(17, 30),
            (match, first, second) =>
              match.orderMoves(
                PLAYER,
                [...first, ...second].slice(0, n),
                x,
                y,
                false,
                FOOT.floorAt(x, y)
              ),
          ],
        ]);
        assert.equal(tide.left, 4, `${n} sent to ${x}, ${y}`);
        assert.equal(tide.outcome, MissionOutcome.Complete, `${n} sent to ${x}, ${y}`);
      }
    }
  });

  it('asks for the mouth as the convoy leaves it, and not of a picket that is gone', () => {
    const asked = objective('the-mouth');
    const tide = played([down, [T(5), up]]);
    const first = tide.row('the-mouth', 0)!.tick;
    assert.ok(Math.abs(first - T(17)) <= ECHO_PASS, `it came at ${first / SIM.TICK_HZ}s`);
    assert.ok(
      tide.lines.some(({ tick, text }) => tick <= T(17, 1) && /whistle is in three/.test(text))
    );
    // One hull left: the row is there, and says it is past saving.
    const alone = played([
      down,
      [T(5), up],
      [
        T(16, 30),
        (_, one, two) => {
          for (const id of [...one, ...two].slice(1)) Health.hp[id] = 0;
        },
      ],
    ]);
    const lost = alone.row('the-mouth', T(17))!;
    assert.equal(lost.status, ObjectiveStatus.Failed);
    assert.equal(lost.gloss, asked.requiresAlive!.gloss);
  });

  it('waits for the whistle while two are left to hold the mouth, and not after', () => {
    // The count of three is broken for good, and the mouth can still be held, or left.
    const sink = (ids: Ids): void => ids.forEach((id) => (Health.hp[id] = 0));
    const two = played([down, [T(5), up], [T(6), (_, first) => sink(first)]]);
    assert.equal(two.closedAtTick, T(20));
    assert.equal(two.outcome, MissionOutcome.Partial);
  });

  it('reads a picket past saving a minute later, and no sound that has not begun', () => {
    // Left in its seats the third is lost at 10:47, and the Call is not sounded until 13:00.
    const tide = played([]);
    const third = tide.losses.find(({ alive }) => alive === 1)!.tick;
    assert.ok(third < T(11), `the third went at ${third / SIM.TICK_HZ}s`);
    assert.ok(
      Math.abs(tide.closedAtTick - third - T(1)) <= 2 * ECHO_PASS,
      `read at ${tide.closedAtTick / SIM.TICK_HZ}s`
    );
    assert.equal(tide.outcome, MissionOutcome.Lost);
    assert.match(tide.epilogue, /Entered: the yard's plant/);
    assert.doesNotMatch(tide.epilogue, /the Call|The count is short/);
    assert.ok(tide.lines.some(({ text }) => /two are not left\. The count is read/.test(text)));
    // No order can change it any more, so no row gives one meanwhile.
    assert.equal(tide.row('last-call', 0)!.gloss, ATTENDING_THE_DOME.overCall!.gloss);
    assert.equal(tide.row('the-picket', third + ECHO_PASS)!.gloss, objective('the-picket').gloss);
  });
});

describe('the basin, as docs/mission-the-dome.md §7 and §13 place it', () => {
  const basin = ATTENDING_THE_DOME.beats.find(
    (b) => b.kind === 'creature' && b.species === FaunaSpecies.Sounder
  )!;

  it('is placed and not driven, by Intake’s idiom, at tick zero', () => {
    assert.equal(basin.atTick, 0, '§9: placed with the map');
    assert.equal(
      basin.kind === 'creature' ? basin.loud : true,
      false,
      'nothing about a sleeping animal is a precursor'
    );
    if (basin.kind !== 'creature') return;
    assert.deepEqual(
      basin.spawnAt,
      { x: 2000, y: 5875, depthM: 2300 },
      '§7, §9: (2000, 5875) at 2,300 m'
    );
    assert.deepEqual(basin.driveTo, { x: 2000, y: 5875 }, '§13: driven to its own spawn');
    assert.equal(basin.untilTick, 0, '§13: so the first pass hands it to its trigger model');
    assert.equal(SOUNDER.depthBandM, 700, '§11: band 1,300–2,700 m');
    assert.equal(SOUNDER.workingDepthM - SOUNDER.depthBandM, 1300);
    assert.equal(SOUNDER.workingDepthM + SOUNDER.depthBandM, 2700);
  });

  it('does not hold the 2,300 m §7 gives it, and no reading in §4 or §7 moves', () => {
    // The second finding. `holdCommitments` restores `homeDepth` to the
    // species' working depth when a commitment expires, and this one expires
    // on the first pass — so the animal climbs from 2,300 to 2,000 at the
    // Drift's vertical speed over the first half-minute.
    if (basin.kind !== 'creature') return;
    assert.equal(SOUNDER.workingDepthM, 2000, '§13: the depth a released Sounder homes to');
    assert.notEqual(
      basin.spawnAt!.depthM,
      SOUNDER.workingDepthM,
      '§7 states 2,300 m and the released animal does not hold it'
    );
    const climbS = (basin.spawnAt!.depthM - SOUNDER.workingDepthM) / DRIFT.VERTICAL_SPEED_MPS;
    assert.equal(climbS, 25, 'twenty-five seconds of it');
    // And why the literal is not corrected for it: the Echo Layer resolves on
    // horizontal distance, so every figure §4 and §7 hang on the basin is a
    // 2D one and none of them moves.
    assert.equal(heardBySounder(35, 625).toFixed(1), '14.6', '§7 still reads 14.6');
    assert.ok(
      basin.spawnAt!.depthM > SOUNDER.workingDepthM - SOUNDER.depthBandM,
      'and both depths are inside the band'
    );
  });
});
