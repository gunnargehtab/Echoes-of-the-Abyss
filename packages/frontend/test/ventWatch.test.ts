/**
 * Which vents and storms are the player's business (#2234, #2262) — docs/audio-direction.md
 * §4, "An eruption" and "A storm", and docs/hazards.md §1 and §5.
 *
 * A vent wakes every minute and a half on a map that has one, and most of them are
 * nobody's. What is held here is which are said, how often, and in what words.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  HAZARDS,
  HazardPhase,
  SIM,
  UnitKind,
  type HazardState,
  type OwnUnit,
} from '@echoes/shared';
import { cannedSnapshot } from './support/cannedMatch.ts';
import { STIR_NEWS_S } from '../src/audio/eruption.ts';
import { lcg } from '../src/audio/menuBed.ts';
import { VentWatch, type VentReport } from '../src/game/ventWatch.ts';

const { WARNING_S, ACTIVE_S, DECAY_S } = HAZARDS.ERUPTION;
const ENDS_S = WARNING_S + ACTIVE_S + DECAY_S;
const RADIUS_M = 700;

const [corvette] = cannedSnapshot().units;
/** A hull `m` metres east of the vent. */
const hull = (id: number, m: number, over: Partial<OwnUnit> = {}): OwnUnit => ({
  ...corvette!,
  id,
  kind: UnitKind.Harvester,
  x: 4000 + m,
  y: 3000,
  ...over,
});

const vent = (over: Partial<HazardState> = {}): HazardState => ({
  id: 1,
  kind: 'geothermal-eruption',
  x: 4000,
  y: 3000,
  radiusM: RADIUS_M,
  phase: HazardPhase.Dormant,
  progress: 0,
  remainingS: 0,
  ...over,
});

/** The vent, or what else runs on `cycle`, as the snapshot has it `s` seconds after it wakes. */
function at(
  s: number,
  over: Partial<HazardState> = {},
  cycle: { WARNING_S: number; ACTIVE_S: number; DECAY_S: number } = HAZARDS.ERUPTION
): HazardState {
  let left = s;
  for (const [phase, lasts] of [
    [HazardPhase.Warning, cycle.WARNING_S],
    [HazardPhase.Active, cycle.ACTIVE_S],
    [HazardPhase.Decay, cycle.DECAY_S],
  ] as const) {
    if (left >= 0 && left < lasts) {
      return vent({ phase, progress: left / lasts, remainingS: lasts - left, ...over });
    }
    left -= lasts;
  }
  return vent(over);
}

const STORM = HAZARDS.STORM;
const STORM_ENDS_S = STORM.WARNING_S + STORM.ACTIVE_S + STORM.DECAY_S;
/** And a storm, `s` seconds after it starts to gather. */
const stormAt = (s: number, over: Partial<HazardState> = {}): HazardState =>
  at(s, { kind: 'resonance-storm', ...over }, STORM);

/** One whole eruption at the Echo rate, with whatever hulls `units` says are there. */
function run(
  watch: VentWatch,
  units: (s: number) => OwnUnit[],
  hazard: (s: number) => HazardState = at,
  endsS = WARNING_S + ACTIVE_S + DECAY_S
): (VentReport & { s: number })[] {
  const out = [];
  for (let i = -5; i <= (endsS + 2) * SIM.ECHO_HZ; i++) {
    const s = i / SIM.ECHO_HZ;
    out.push({ s, ...watch.read([hazard(s)], units(s)) });
  }
  return out;
}

const said = (reports: (VentReport & { s: number })[]) =>
  reports.flatMap(({ s, rows }) => rows.map(({ hulls, what }) => [s, hulls.length, what]));

describe('the vent under a hull', () => {
  it('is said once as it wakes and once as it goes off, and heard all through', () => {
    const reports = run(new VentWatch(), () => [hull(1, 300)]);
    assert.deepEqual(said(reports), [
      [0, 1, 'over a waking vent — 25 s to clear'],
      [WARNING_S, 1, 'caught in an eruption'],
    ]);
    const heard = reports.filter(({ under }) => under !== undefined);
    assert.equal(heard[0]!.s, 0);
    assert.ok(Math.abs(heard.length / SIM.ECHO_HZ - (WARNING_S + ACTIVE_S + DECAY_S)) < 0.3);
    // The server's own countdown, and not a clock kept here.
    const warning = heard.filter(({ under }) => under!.phase === HazardPhase.Warning);
    for (const { s, under } of warning) assert.ok(Math.abs(under!.progress - s / WARNING_S) < 1e-9);
    // One breath, at the first of it. The burst is the news of the rest.
    assert.deepEqual(
      heard.filter(({ under }) => under!.news).map(({ s }) => s),
      [0]
    );
    assert.deepEqual(
      reports.flatMap(({ s, bursts }) => bursts.map(({ caught }) => [s, caught])),
      [[WARNING_S, true]]
    );
  });

  it('stops being heard when the hull is clear, and goes off without it', () => {
    const reports = run(new VentWatch(), (s) => [hull(1, s < 10 ? 300 : 900)]);
    assert.ok(reports.every(({ s, under }) => (under !== undefined) === (s >= 0 && s < 10)));
    assert.deepEqual(said(reports).length, 1);
    assert.deepEqual(
      reports.flatMap(({ bursts }) => bursts.map(({ caught }) => caught)),
      [false],
      'and what goes off is weather'
    );
  });

  it('gives a hull that sails over it late what time there is left', () => {
    const reports = run(new VentWatch(), (s) => [hull(1, s < 16 ? 900 : 300)]);
    assert.deepEqual(said(reports)[0], [16, 1, 'over a waking vent — 9 s to clear']);
    // And never none, while there is any.
    const last = WARNING_S - 0.2;
    const [row] = said(run(new VentWatch(), (s) => [hull(1, s < last - 0.01 ? 900 : 300)]));
    assert.deepEqual(row, [last, 1, 'over a waking vent — 1 s to clear']);
  });

  it('says so to a hull that sails into the middle of one', () => {
    const reports = run(new VentWatch(), (s) => [hull(1, s < WARNING_S + 1 ? 900 : 300)]);
    assert.deepEqual(said(reports), [[WARNING_S + 1, 1, 'caught in an eruption']]);
    assert.ok(reports.find(({ under }) => under !== undefined)!.under!.news);
  });

  it('says one thing of a fleet, and nothing more of a hull that weaves on the rim', () => {
    // Four sail over it one after another, and one of them keeps crossing its edge.
    const fleet = (s: number): OwnUnit[] =>
      [0, 1, 2, 3].map((i) => hull(i, s < 2 + i ? 900 : i === 3 && s % 1 < 0.5 ? 701 : 300));
    assert.deepEqual(said(run(new VentWatch(), fleet)), [
      [2, 1, 'over a waking vent — 23 s to clear'],
      [WARNING_S, 3, 'caught in an eruption'],
    ]);
    const weaver = (s: number): OwnUnit[] => [hull(1, s % 1 < 0.5 ? 699 : 701)];
    assert.equal(said(run(new VentWatch(), weaver)).length, 2, 'warned once and caught once');
  });

  it('names a hull that joined another, once it is the one left there', () => {
    // The player who moves the first has done all that the one row asked of them.
    const outlasts = run(new VentWatch(), (s) => [
      hull(1, s < 6 ? 300 : 900),
      hull(2, s < 3 ? 900 : 300),
    ]);
    assert.deepEqual(said(outlasts), [
      [0, 1, 'over a waking vent — 25 s to clear'],
      [6, 1, 'over a waking vent — 19 s to clear'],
      [WARNING_S, 1, 'caught in an eruption'],
    ]);
    const breaths = outlasts.filter(({ under }) => under?.news).map(({ s }) => s);
    assert.deepEqual(breaths, [0, 6], 'and the ear with the log');
    // Or that left with the first of them, and is back alone.
    const returns = run(new VentWatch(), (s) => [
      hull(1, s < 6 ? 300 : 900),
      hull(2, (s >= 3 && s < 6) || s >= 12 ? 300 : 900),
    ]);
    assert.deepEqual(said(returns)[1], [12, 1, 'over a waking vent — 13 s to clear']);
  });

  for (const [name, hazard, sets, endsS] of [
    [
      'leaves nobody over a vent with none of them named, and names nobody for nothing',
      at,
      WARNING_S,
      WARNING_S + ACTIVE_S + DECAY_S,
    ],
    ['and nobody in a storm', stormAt, STORM.WARNING_S, STORM_ENDS_S],
  ] as const) {
    it(name, () => {
      // Three hulls in and out of the ring as they please, four hundred times over.
      for (let seed = 1; seed <= 400; seed++) {
        const chance = lcg(seed);
        const legs = [1, 2, 3].map(() => Array.from({ length: 8 }, () => chance() * endsS));
        const inside = (i: number, s: number): boolean =>
          legs[i]!.filter((turn) => turn <= s).length % 2 === 1;
        const reports = run(
          new VentWatch(),
          (s) => [0, 1, 2].map((i) => hull(i + 1, inside(i, s) ? 300 : 900)),
          hazard,
          endsS
        );
        const named = { waking: new Set<number>(), after: new Set<number>() };
        for (const { s, rows, under, storm } of reports) {
          const told = s < sets ? named.waking : named.after;
          for (const { hulls } of rows) {
            assert.ok(
              hulls.some(({ id }) => !told.has(id)),
              `seed ${seed}, ${s} s: a row with no news in it`
            );
            for (const { id } of hulls) told.add(id);
          }
          const there = [1, 2, 3].filter((_, i) => inside(i, s));
          const heard = under ?? storm;
          assert.equal(heard !== undefined, s >= 0 && s < endsS - 1e-9 && there.length > 0);
          if (heard === undefined) continue;
          assert.ok(
            there.some((id) => told.has(id)),
            `seed ${seed}, ${s} s: ${there} and not a word`
          );
        }
      }
    });
  }

  it('starts again though the signal was lost for the whole of the sleep between', () => {
    // Back within the grace a dropped signal is given, into the next eruption, with the
    // last snapshot of the one before it the last thing heard.
    for (const [heardUntil, backAt] of [
      [2, 0],
      [20, 1],
      [WARNING_S + 2, 5],
      [WARNING_S + ACTIVE_S + 1, WARNING_S + 1],
      [WARNING_S + ACTIVE_S + 4, WARNING_S + ACTIVE_S + 1],
    ] as const) {
      const watch = new VentWatch();
      for (let s = 0; s <= heardUntil; s += 0.2) watch.read([at(s)], [hull(1, 300)]);
      const { rows, under } = watch.read([at(backAt)], [hull(1, 300)]);
      assert.equal(rows.length, 1, `heard until ${heardUntil} s, and back at ${backAt}`);
      if (backAt < WARNING_S) assert.ok(under?.news, 'and the ear with the log');
    }
  });

  it('starts again with the next eruption, and with the next match', () => {
    const watch = new VentWatch();
    for (let i = 0; i < 2; i++) assert.equal(said(run(watch, () => [hull(1, 300)])).length, 2);
    // Reset in the middle of one: a new match may open on the same vent in any phase.
    watch.read([at(5)], [hull(1, 300)]);
    watch.reset();
    const [row] = watch.read([at(8)], [hull(1, 300)]).rows;
    assert.equal(row?.what, 'over a waking vent — 17 s to clear');
  });

  it('is told six seconds early to a Knight, and counts what they are told', () => {
    // docs/hazards.md §1: the ring closes over 31 s for them, and it is their snapshot.
    const early = HAZARDS.ERUPTION.HADRON_WARNING_BONUS_S;
    const whole = WARNING_S + early;
    const theirs = (s: number): HazardState =>
      s >= -early && s < WARNING_S
        ? vent({
            phase: HazardPhase.Warning,
            progress: (s + early) / whole,
            remainingS: WARNING_S - s,
          })
        : at(s);
    const watch = new VentWatch();
    watch.read([theirs(-early - 1)], [hull(1, 300)]);
    const { rows, under } = watch.read([theirs(-early)], [hull(1, 300)]);
    assert.equal(rows[0]?.what, `over a waking vent — ${whole} s to clear`);
    assert.equal(under?.progress, 0);
  });

  it('is only ever a hull the player can move, and only ever what takes hull', () => {
    for (const nobody of [
      hull(1, 300, { aboard: 9 }),
      hull(1, 300, { kind: UnitKind.Spark }),
      hull(1, RADIUS_M + 1),
    ]) {
      const reports = run(new VentWatch(), () => [nobody]);
      assert.deepEqual(said(reports), []);
      assert.ok(reports.every(({ under }) => under === undefined));
    }
    for (const kind of ['cold-shock', 'kelp-entanglement'] as const) {
      const reports = run(
        new VentWatch(),
        () => [hull(1, 300)],
        (s) => at(s, { kind })
      );
      assert.ok(reports.every((r) => (r.under ?? r.storm) === undefined));
      assert.ok(reports.every((r) => r.rows.length + r.bursts.length === 0));
    }
  });

  /** Two vents, the second `lag` seconds behind, with hulls in and out of each as they please. */
  const two = (lag: number, inFirst: (s: number) => boolean, inSecond: (s: number) => boolean) => {
    const watch = new VentWatch();
    const out = [];
    for (let i = -5; i <= (ENDS_S + lag + 2) * SIM.ECHO_HZ; i++) {
      const s = i / SIM.ECHO_HZ;
      const hazards = [at(s), at(s - lag, { id: 2, x: 6000 })];
      const units = [hull(1, inFirst(s) ? 300 : 950), hull(2, inSecond(s) ? 1900 : 1050)];
      out.push({ s, ...watch.read(hazards, units) });
    }
    return out;
  };
  const always = (): boolean => true;

  it('is the one last said, where hulls stand over two, so that each row has its sound (#2491)', () => {
    const heard = two(10, always, always);
    assert.deepEqual(
      heard.filter(({ under }) => under?.news).map(({ s, under }) => [s, under!.x]),
      [
        [0, 4000],
        [10, 6000],
      ]
    );
    const at4000 = (s: number): boolean => heard.find((r) => r.s === s)!.under!.x === 4000;
    assert.ok(!at4000(20), 'it stays with the one it told of');
    assert.ok(at4000(WARNING_S) && at4000(WARNING_S + 3), 'until the other goes off');
    assert.ok(!at4000(WARNING_S + ACTIVE_S), 'and has begun to subside');
    // And goes back to the first when the second is clear.
    const left = two(10, always, (s) => s < 15);
    assert.equal(left.find(({ s }) => s === 16)!.under!.x, 4000);
  });

  it('is the one going off sooner, of two said on one snapshot, and stays with it', () => {
    const watch = new VentWatch();
    const units = [hull(1, 300), hull(2, 1900)];
    for (let s = 3; s < 10; s += 0.2) {
      const { under } = watch.read([at(s), at(s + 6, { id: 2, x: 6000 })], units);
      assert.deepEqual([under?.x, under?.news], [6000, s === 3]);
    }
  });

  it('is the one already going off, where hulls sail into that and a waking one at once', () => {
    for (const turned of [false, true]) {
      const watch = new VentWatch();
      const read = (s: number, units: OwnUnit[]): VentReport => {
        const hazards = [at(s), at(s - 10, { id: 2, x: 6000 })];
        return watch.read(turned ? hazards.reverse() : hazards, units);
      };
      read(WARNING_S + 1, []);
      const { rows, under } = read(WARNING_S + 1.2, [hull(1, 300), hull(2, 1900)]);
      assert.equal(rows.length, 2);
      assert.deepEqual([under?.x, under?.news], [4000, true]);
    }
  });

  it('is the one that wakes as another goes off, which has its burst', () => {
    // In either order of the two: the snapshot's is nobody's.
    for (const turned of [false, true]) {
      const watch = new VentWatch();
      const units = [hull(1, 300), hull(2, 1900)];
      const read = (s: number): VentReport => {
        const hazards = [at(s), at(s - WARNING_S, { id: 2, x: 6000 })];
        return watch.read(turned ? hazards.reverse() : hazards, units);
      };
      read(WARNING_S - 0.2);
      const { rows, under, bursts } = read(WARNING_S);
      assert.equal(rows.length, 2);
      assert.deepEqual([under?.x, under?.news], [6000, true]);
      assert.deepEqual(
        bursts.map(({ x, caught }) => [x, caught]),
        [[4000, true]]
      );
      assert.equal(read(WARNING_S + 0.2).under?.x, 6000, 'and the breath is not cut short');
    }
  });

  it('writes no row without its breath or its burst, however hulls come and go over two', () => {
    let together = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const chance = lcg(seed);
      const legs = [1, 2].map(() => Array.from({ length: 8 }, () => chance() * 2 * ENDS_S));
      const inside = (i: number) => (s: number) =>
        legs[i]!.filter((turn) => turn <= s).length % 2 === 1;
      // In one of four the second wakes as the first goes off.
      const any = Math.round(chance() * ENDS_S * SIM.ECHO_HZ) / SIM.ECHO_HZ;
      const lag = seed % 4 === 0 ? WARNING_S : any;
      for (const { s, rows, under, bursts } of two(lag, inside(0), inside(1))) {
        const breathed = rows.filter(({ x }) => !bursts.some((burst) => burst.x === x));
        const where = `seed ${seed}, ${s} s`;
        if (lag === WARNING_S && s === lag && rows.length === 2) together++;
        assert.equal(under?.news === true, breathed.length > 0, where);
        // Two told of on one snapshot are one breath, and it is from one of them.
        if (breathed.length > 0)
          assert.ok(
            breathed.some(({ x }) => x === under!.x),
            where
          );
      }
    }
    assert.ok(together > 10, `one woke under a hull as the other went off ${together} times`);
  });

  it('never fades out with one vent while a hull is over another that is not subsiding', () => {
    // The stir going quiet is the all-clear (§4), and it follows a subsiding vent to nothing.
    let gaveWay = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const chance = lcg(seed);
      const legs = [1, 2].map(() => Array.from({ length: 8 }, () => chance() * 2 * ENDS_S));
      const inside = (i: number) => (s: number) =>
        legs[i]!.filter((turn) => turn <= s).length % 2 === 1;
      const lag = Math.round(chance() * ENDS_S * SIM.ECHO_HZ) / SIM.ECHO_HZ;
      let breathedAt = -Infinity;
      for (const { s, under } of two(lag, inside(0), inside(1))) {
        if (under?.news) breathedAt = s;
        const over = [at(s), at(s - lag)].filter((_, i) => inside(i)(s));
        const pressing = over.some(
          ({ phase }) => phase === HazardPhase.Warning || phase === HazardPhase.Active
        );
        if (!pressing) continue;
        if (over.some(({ phase }) => phase === HazardPhase.Decay)) gaveWay++;
        // But for the breath of a hull that sails into the one subsiding, which is whole.
        if (s - breathedAt < STIR_NEWS_S - 1e-6) continue;
        assert.notEqual(under?.phase, HazardPhase.Decay, `seed ${seed}, ${s} s`);
      }
    }
    assert.ok(gaveWay > 100, `one subsided under a hull beside another ${gaveWay} times`);
  });

  it('breathes whole of a subsiding vent a hull sails into, and then goes back to the other', () => {
    // The second wakes ten seconds behind the first, and is the one heard until then.
    const sails = WARNING_S + ACTIVE_S + 1;
    const heard = two(10, (s) => s >= sails, always);
    const from = heard.findIndex(({ s }) => s === sails);
    assert.ok(heard[from]!.under?.news);
    const breath = Math.round(STIR_NEWS_S * SIM.ECHO_HZ);
    assert.deepEqual(
      heard.slice(from - 1, from + breath + 1).map(({ under }) => under!.x),
      [6000, ...Array.from({ length: breath }, () => 4000), 6000]
    );
  });

  it('never calls a vent that was already going off a burst', () => {
    // A match rejoined in the middle of one: the ring is there and the bang was not heard.
    assert.deepEqual(new VentWatch().read([at(WARNING_S + 1)], []).bursts, []);
  });
});

describe('the storm on a hull (#2262)', () => {
  const through = (units: (s: number) => OwnUnit[]) =>
    run(new VentWatch(), units, stormAt, STORM_ENDS_S);

  it('is said as it gathers and as it sets in, and heard until it has stopped taking hull', () => {
    const reports = through(() => [hull(1, 300)]);
    assert.deepEqual(said(reports), [
      [0, 1, 'in a gathering storm — 12 s to clear'],
      [STORM.WARNING_S, 1, 'caught in a storm — it lasts 38 s'],
    ]);
    const heard = reports.filter(({ storm }) => storm !== undefined);
    assert.ok(Math.abs(heard.length / SIM.ECHO_HZ - STORM_ENDS_S) < 0.3);
    // A vent's burst is the news of its going off. A storm has none, so its breath is.
    assert.deepEqual(
      heard.filter(({ storm }) => storm!.news).map(({ s }) => s),
      [0, STORM.WARNING_S]
    );
    assert.ok(reports.every(({ under, bursts }) => under === undefined && bursts.length === 0));
  });

  it('stops being heard when the hull is clear, and says nothing of one with nobody in it', () => {
    const left = through((s) => [hull(1, s < 20 ? 300 : 900)]);
    assert.ok(left.every(({ s, storm }) => (storm !== undefined) === (s >= 0 && s < 20)));
    const nobody = through(() => [hull(1, 900)]);
    assert.ok(nobody.every(({ storm, rows }) => storm === undefined && rows.length === 0));
  });

  it('tells a hull that sails into one how long there is left of it', () => {
    const row = (from: number) => said(through((s) => [hull(1, s < from ? 900 : 300)]))[0];
    assert.deepEqual(row(22), [22, 1, 'caught in a storm — it lasts 28 s']);
    // Subsiding, it takes half as much hull and is no all-clear.
    assert.deepEqual(row(45), [45, 1, 'caught in a storm — it lasts 5 s']);
  });

  /** Two storms, the second `lag` seconds behind, with hulls in and out of each as they please. */
  const two = (lag: number, inFirst: (s: number) => boolean, inSecond: (s: number) => boolean) => {
    const watch = new VentWatch();
    const out = [];
    for (let i = -5; i <= (STORM_ENDS_S + lag + 2) * SIM.ECHO_HZ; i++) {
      const s = i / SIM.ECHO_HZ;
      const hazards = [stormAt(s), stormAt(s - lag, { id: 2, x: 6000 })];
      const units = [hull(1, inFirst(s) ? 300 : 950), hull(2, inSecond(s) ? 1900 : 1050)];
      out.push({ s, ...watch.read(hazards, units) });
    }
    return out;
  };

  it('is the one last said, where hulls stand in two, so that each row has its breath', () => {
    // Five seconds apart is what the two northern storms of the Abyssal Rift Corridor are.
    const heard = two(
      5,
      () => true,
      () => true
    );
    assert.deepEqual(
      heard.filter(({ storm }) => storm?.news).map(({ s, storm }) => [s, storm!.x]),
      [
        [0, 4000],
        [5, 6000],
        [STORM.WARNING_S, 4000],
        [STORM.WARNING_S + 5, 6000],
      ]
    );
    // And between them it stays with the one it told of, for as long as a hull is in it.
    assert.equal(heard.find(({ s }) => s === 8)!.storm!.x, 6000);
    const left = two(
      5,
      () => true,
      (s) => s < 8
    );
    assert.equal(left.find(({ s }) => s === 9)!.storm!.x, 4000, 'and goes back when it is clear');
  });

  it('writes no row without a breath from where it is, however hulls come and go in two', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const chance = lcg(seed);
      const legs = [1, 2].map(() => Array.from({ length: 8 }, () => chance() * STORM_ENDS_S));
      const inside = (i: number) => (s: number) =>
        legs[i]!.filter((turn) => turn <= s).length % 2 === 1;
      for (const { s, rows, storm } of two(chance() * STORM_ENDS_S, inside(0), inside(1))) {
        assert.equal(storm?.news === true, rows.length > 0, `seed ${seed}, ${s} s`);
        if (rows.length > 0) assert.ok(rows.some(({ x }) => x === storm!.x));
      }
    }
  });

  it('is heard beside a vent, each as itself', () => {
    const watch = new VentWatch();
    const { under, storm, rows } = watch.read([at(3), stormAt(3, { id: 2 })], [hull(1, 300)]);
    assert.ok(under?.news && storm?.news);
    assert.equal(rows.length, 2);
  });
});
