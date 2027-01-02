/**
 * The Second Seeding 4, read and run — docs/mission-deep-furrow.md.
 *
 * `missions.test.ts` holds every mission to campaign.md §10's conventions;
 * this file holds Deep Furrow to the things only its own document claims, and
 * to the one row the format learned in order to hold it at all.
 *
 * - **The garden rates the hulls standing in it** (§4.1). The headline claim,
 *   and the only one in the document that cannot be checked by reading a
 *   table: three PR-2 tenders in PR-3 water, and whether they crush is a fact
 *   about what happens at 60 Hz to a hull standing in a rectangle. Played,
 *   both ways — inside the furrow and one cell east of it, in the same match.
 * - **The sowing writes both halves on one tick** (§4.3). The water over the
 *   second furrow goes from carrying at 1.6 to absorbing at 0.55, *and* the
 *   rock starts holding a hull that was paying four a second for it — one
 *   `ground` beat, and the second half is what makes §8's last five minutes a
 *   decision rather than a crush ledger.
 * - **The arithmetic is the engine's** (§6, §7, §13). Every ratio in those two
 *   sections is re-derived here from `pathPropagation` **and**
 *   `thermoclineFactor` rather than from a biome constant, exactly as §13 asks
 *   — so a moved layer or a repainted region moves the document's ranges
 *   instead of falsifying them.
 * - **The reveal is the row's whole honesty** (§8). *tended* is an `extract`,
 *   `extract` is not standing, and a Met non-standing row never re-derives —
 *   so the row is revealed at 15:30 and the residual is twenty-four seconds,
 *   which is measured here rather than asserted.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  Biome,
  DEPTH,
  Faction,
  FaunaSpecies,
  MISSION,
  MissionOutcome,
  ObjectiveStatus,
  PROPAGATION_FACTOR,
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
import { defineQuery } from 'bitecs';
import { Health, Owner, Position, Pressure, Unit } from '../src/sim/components.ts';
import { Match } from '../src/sim/match.ts';
import { ANHOLT_FURROW } from '../src/sim/maps/missions/anholtFurrow.ts';
import { mapById, missionMapById, terrainFor } from '../src/sim/maps/index.ts';
import type { MapDefinition, MapRect } from '../src/sim/maps/types.ts';
import { SEEDING_DEEP_FURROW } from '../src/sim/missions/deepFurrow.ts';
import { MISSIONS } from '../src/sim/missions/index.ts';
import type { MissionDefinition } from '../src/sim/missions/types.ts';
import { Pathfinder } from '../src/sim/pathfinding.ts';
import { shapeContains } from '../src/sim/terrain.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;
const PLAYER = SEEDING_DEEP_FURROW.playerSlot;
const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;
const hulls = defineQuery([Unit, Owner, Position]);

const HARVESTER = statsFor(UnitKind.Harvester);
const SCOUT = statsFor(UnitKind.LightScout);
const SUBMERSIBLE = statsFor(UnitKind.AbyssalSubmersible);
const HOLLOW = faunaStatsFor(FaunaSpecies.Hollow);
const DRAYMAW = faunaStatsFor(FaunaSpecies.Draymaw);

/** §11's places, as points, so the two sections' figures have ends to walk between. */
const FOOT = { x: 2000, y: 250, depthM: 900 };
const MOUTH = { x: 2000, y: 500, depthM: 900 };
/** The mouth again, five seconds into a dive: 900 + 5 × 45 is inside the duct. */
const MOUTH_IN_DUCT = { x: 2000, y: 500, depthM: 1125 };
const THROAT = { x: 2000, y: 1000, depthM: 1750 };
const GARDEN = { x: 1750, y: 2125, depthM: 2200 };
const GARDEN_MID = { x: 2000, y: 2125, depthM: 2200 };
const SOWING = { x: 2625, y: 2125, depthM: 2200 };
const SILL = { x: 2000, y: 2750, depthM: 2400 };
const BELOW = { x: 2000, y: 2950, depthM: 2400 };
const PACK = { x: 500, y: 250, depthM: 900 };
const WEST_WALL_HOLLOW = { x: 1350, y: 1000, depthM: 1700 };

const terrain = terrainFor(ANHOLT_FURROW);

interface Pair {
  x: number;
  y: number;
  depthM: number;
}

/**
 * §7's model, restated from the prose rather than read off the Echo Layer:
 * "each pair's PF the mean `pathPropagation` walks over the 250 m cells
 * between the two ends", times "the thermocline's pair factor applied where
 * the two ends are on opposite sides of the duct".
 *
 * Two functions the document names, composed the way it names them — and
 * neither of them a biome constant, which is exactly §13's ask: a repaint of
 * the furrow or a moved layer moves these numbers instead of falsifying the
 * table that quotes them.
 */
function ratio(sig: number, from: Pair, to: Pair, hyd: number): number {
  const pf = terrain.pathPropagation(from.x, from.y, to.x, to.y);
  const layer = thermoclineFactor(from.depthM, to.depthM);
  return detectionRatio(sig, pf * layer, Math.hypot(to.x - from.x, to.y - from.y), hyd);
}

/** The range at which SIG through a given water reaches HYD at a tier's multiple. */
function rangeAt(sig: number, pf: number, hyd: number, multiple: number): number {
  let low = 1;
  let high = 40000;
  for (let i = 0; i < 80; i++) {
    const mid = (low + high) / 2;
    if (detectionRatio(sig, pf, mid, hyd) >= multiple) low = mid;
    else high = mid;
  }
  return Math.round(low);
}

/** Two decimals, because that is the precision §6 and §7 quote their ratios at. */
function near(actual: number, claimed: number, tolerance: number, what: string): void {
  assert.ok(
    Math.abs(actual - claimed) <= tolerance,
    `${what}: the document says ${claimed} and the engine says ${actual.toFixed(2)}`
  );
}

function furrowMatch(seed = 4): Match {
  const map = missionMapById(SEEDING_DEEP_FURROW.mapId)!;
  return new Match(map, { mission: SEEDING_DEEP_FURROW, fauna: false, seed });
}

const player = SEEDING_DEEP_FURROW.parties.find((party) => party.slot === PLAYER)!;
const tenders = player.units.filter((unit) => unit.role === 'tender');
const byId = (id: string) => SEEDING_DEEP_FURROW.objectives.find((o) => o.id === id)!;
const region = (id: string) => SEEDING_DEEP_FURROW.regions.find((r) => r.id === id)!;

describe('the working day, as docs/mission-deep-furrow.md §2 and §3 send it down', () => {
  it('is three unrefit tenders and two refit scouts, and nothing else', () => {
    assert.equal(SEEDING_DEEP_FURROW.mapId, 'anholt-furrow', '§11: the cleft under Anholt');
    assert.equal(SEEDING_DEEP_FURROW.playerFaction, Faction.Pelagia);
    assert.equal(tenders.length, 3, '§3: three tenders, one of them the sower');
    for (const hull of tenders) {
      assert.equal(hull.kind, UnitKind.Harvester);
      assert.equal(
        hull.pressureRating,
        undefined,
        '§2: unrefit — the argument is that an ordinary tender lives at 2,200 m'
      );
      assert.equal(hull.depthM, 900, '§11: seated at the Foot, above the layer');
      assert.equal(hull.armed, undefined, '§3: no weapons — not struck, simply not grown');
    }
    // §3's finding against two built documents, asserted so a "correction" of
    // the constant back to PR-1 fails here rather than in a playthrough: the
    // Harvester is PR-2 on the roster and this whole mission is priced on it.
    assert.equal(HARVESTER.pressureRating, 2, '§3: `units.ts` gives the Harvester PR-2');
    assert.equal(HARVESTER.maxHp, 300);
    assert.equal(HARVESTER.sigIdle, 18, '§3: the roster’s idle, not Tend’s eight');
    assert.equal(HARVESTER.sigCruise, 40);
    assert.equal(HARVESTER.speed, 40);

    const watch = player.units.filter((unit) => unit.role === 'watch');
    assert.equal(watch.length, 2, '§3: the programme’s two proof hulls');
    for (const hull of watch) {
      assert.equal(hull.kind, UnitKind.LightScout);
      assert.equal(hull.pressureRating, 3, '§3: PR-3 by refit, against the roster’s 1');
      assert.equal(SCOUT.pressureRating, 1, 'and the refit is a mission fact, never a roster one');
      assert.equal(SCOUT.hyd, 70, '§3: the only ears the day has under the layer');
    }
    assert.equal(player.structures, undefined, 'no Bastion, no yard, and no bloom-bed');
    assert.equal(player.emitters, undefined);
    assert.equal(SEEDING_DEEP_FURROW.startingNodules, undefined, '§3: the day earns nothing');
  });

  it('carries sixteen aboard the three, by household', () => {
    // §3, §8: the count is read out at the close and is never ranked, so it is
    // authored per hull rather than derived from one.
    assert.deepEqual(
      tenders.map((hull) => hull.souls),
      [5, 7, 4]
    );
    assert.equal(
      tenders.reduce((total, hull) => total + (hull.souls ?? 0), 0),
      16,
      '§3: sixteen, and *the-day*’s met reading says the number'
    );
    assert.match(byId('the-day').reading!.met, /Sixteen aboard, by household/);
  });

  it('locks the five ordnance affordances and the yard, and leaves the button on the panel', () => {
    const locked = new Map(SEEDING_DEEP_FURROW.locks.map((lock) => [lock.ability, lock.reason]));
    for (const ability of [
      'weapons',
      'torpedoes',
      'mines',
      'depthCharges',
      'noisemakers',
    ] as const) {
      assert.ok(locked.has(ability), `§3 does not grow ${ability} and the literal does`);
      assert.match(locked.get(ability)!, /not grown/, '§3: one reason, in register, five times');
    }
    assert.match(locked.get('construction')!, /it is sown/, '§3: nothing is built on a furrow');
    // §3, §4: mission 4, and the button arrived in mission 3. Not locked, and
    // priced instead — a ping is Commit-loud to both walls at once.
    assert.ok(!locked.has('activeSonar'), '§3: the plateaus have never asked the deep anything');
    assert.equal(SEEDING_DEEP_FURROW.sigBudget, 45, '§4: the sowing’s own figure');
    assert.equal(SEEDING_DEEP_FURROW.silenceCeilingSig, 100, '§9: no silence order');
    assert.equal(SEEDING_DEEP_FURROW.debtCapS, 0);
    assert.equal(SEEDING_DEEP_FURROW.arrayTag, undefined, '§9: no array to lend');
    assert.equal(SEEDING_DEEP_FURROW.escortRadiusM, 0, '§9: nothing waits for a gun');
    assert.equal(SEEDING_DEEP_FURROW.fauna, false, '§11: every creature is authored');
  });

  it('prices Silent Running in both directions, as §3 states it', () => {
    // The three sentences §3 spends on the button, each of them a roster
    // figure rather than a claim this document makes: a silent tender reads
    // 4.5 and climbs at 32, a silent scout reads 3.5 and climbs at 96, and a
    // dive floors SIG at 72 whatever the button says.
    const silent = (idle: number) =>
      SILENT_RUNNING.SIG_MIN +
      (SILENT_RUNNING.SIG_MAX - SILENT_RUNNING.SIG_MIN) * Math.min(1, Math.max(0, idle / 60));
    assert.equal(silent(HARVESTER.sigIdle), 4.5, '§3: a silent tender reads 4.5');
    assert.equal(silent(SCOUT.sigIdle), 3.5, '§3: a silent scout reads 3.5');
    assert.equal(HARVESTER.speed * SILENT_RUNNING.PELAGIA_SPEED_MULTIPLIER, 32, '§3: 32 m/s');
    assert.equal(SCOUT.speed * SILENT_RUNNING.PELAGIA_SPEED_MULTIPLIER, 96, '§3: 96 m/s');
    assert.equal(DEPTH.DESCENT_SIG, 72, '§3, §4: the descent floors SIG at 72 regardless');
    assert.equal(DEPTH.DESCENT_RATE_MPS, 45);
    assert.equal(DEPTH.ASCENT_RATE_MPS, 15, '§3: ascent is slow and adds no SIG');
  });
});

describe('the sowing, as docs/mission-deep-furrow.md §4.3 authors it', () => {
  const sowing = SEEDING_DEEP_FURROW.soundings![0]!;

  it('holds sixty seconds at forty-five, inside 250 m, on the sower', () => {
    assert.equal(SEEDING_DEEP_FURROW.soundings!.length, 1, '§8: one authored sounding');
    assert.equal(sowing.tag, 'sower', '§3: the hull carrying the Kell seed');
    assert.deepEqual([sowing.x, sowing.y], [2625, 2125], '§4: the point');
    assert.equal(sowing.radiusM, 250);
    assert.equal(sowing.holdTicks, T(1), '§4: sixty seconds');
    assert.equal(sowing.sig, 45, '§4: the working figure of a Standard cut');
  });

  it('puts the whole hold on ground the standing furrow does not rate', () => {
    // §4's one geometric argument, and the reason the point is at 2,625: the
    // sower stands at x >= 2,375 and the grant ends at x 2,250, so every
    // second of the sowing is paid for on unseeded ground. A point placed even
    // 130 m west would let the sowing be taken from inside the garden, which
    // takes the four a second out of the mission.
    const standing = region('standing-furrow');
    assert.equal(standing.x + standing.widthM, 2250, '§11: the ten-year ground ends here');
    assert.ok(
      sowing.x - sowing.radiusM > standing.x + standing.widthM,
      `§4: the hold's west edge is ${sowing.x - sowing.radiusM} and the grant ends at 2,250`
    );
    // And the same clearance against the Spire aura §3's approximation would
    // have had, which is the figure §4 actually quotes.
    assert.equal(1700 + STRUCTURE_AURAS.SOUNDING_SPIRE.RADIUS_M, 2300, '§4: the bed’s aura edge');
    assert.ok(sowing.x - sowing.radiusM > 2300, '§4: x >= 2,375 against an aura ending at 2,300');
    // The point is bare rock, in the region the ground beat repaints.
    const second = region('second-furrow');
    assert.ok(sowing.x >= second.x && sowing.x <= second.x + second.widthM);
    near(
      terrain.propagationAt(sowing.x, sowing.y),
      PROPAGATION_FACTOR[Biome.AbyssalTrench],
      0.001,
      '§4: the sowing stands on bare rock'
    );
  });

  it('costs the hull §4’s arithmetic, and leaves thirty-five of three hundred', () => {
    // §4's table, re-derived from the crush rule rather than transcribed: a
    // PR-2 hull at 2,200 m pays 4 × deficit² a second, the hold is sixty
    // seconds, and the walk is measured rather than quoted — the grant ends
    // where `standing-furrow` ends and the hold begins at the sounding's west
    // edge, so it is 125 m each way at the roster's 40 m/s.
    //
    // The document said 75 m and this test agreed with it by accident: it
    // reused the 75 it had just derived as *seconds of hull* as though it were
    // metres of ground. Two wrongs that read as one right. The furrow's grant
    // ends at 2,250; only the Sounding Spire approximation §3 has since
    // disowned ended at 2,300, and 2,375 − 2,300 is where the 75 came from.
    const perSecond = crushAttritionPerSecond(HARVESTER.pressureRating, 2200);
    assert.equal(requiredPressureRating(2200), 3, '§4: the water asks PR-3');
    assert.equal(perSecond, 4, '§4: four points a second, unhealable');
    assert.equal(
      HARVESTER.maxHp / perSecond,
      75,
      '§4: three hundred points is seventy-five seconds'
    );
    const standing = region('standing-furrow');
    const walkM = sowing.x - sowing.radiusM - (standing.x + standing.widthM);
    assert.equal(walkM, 125, '§4: the grant ends at 2,250 and the hold begins at 2,375');
    const walkS = walkM / HARVESTER.speed;
    near(walkS, 3.125, 0.001, '§4: the walk out from under the grant');
    const spent = perSecond * (60 + 2 * walkS);
    near(spent, 265, 0.5, '§4: the sowing costs this much hull');
    near(HARVESTER.maxHp - spent, 35, 0.5, '§4: left, of three hundred');
    // §4's last row: a sower that climbs to the Abyssal line instead of
    // walking back west is dead before it gets there.
    const climbS = (2200 - 1800) / DEPTH.ASCENT_RATE_MPS;
    near(climbS, 26.7, 0.1, '§4: 400 m at 15 m/s');
    near(climbS * perSecond, 107, 0.5, '§4: 107, and it is dead at eighteen hundred');
    assert.ok(climbS * perSecond > 35, '§4: “and it is dead at eighteen hundred”');
  });

  it('addresses the sower by its load rather than by a second role', () => {
    // §13's finding against the plan: `MissionUnit.role` is singular, and a
    // `role: 'sower'` would take the sower out of *the-day*'s count of three.
    const lift = SEEDING_DEEP_FURROW.lifts![0]!;
    assert.equal(lift.id, 'kell-seed');
    assert.equal(lift.tag, 'sower');
    assert.equal(lift.region, 'the-foot', '§3: rigged on the first pass, before the day moves');
    assert.equal(lift.cutTicks, 0, '§3: cut time zero — the gift run’s shape');
    assert.equal(lift.cutSig, 0, 'and never loud: a seeding is not a work site');
    const ottilie = SEEDING_DEEP_FURROW.conditionalBeats!.find(
      (beat) => beat.kind === 'say' && beat.speaker.startsWith('Ottilie')
    )!;
    assert.deepEqual(ottilie.when, {
      kind: 'extract',
      role: 'tender',
      region: 'second-furrow',
      count: 1,
      loaded: 'kell-seed',
    });
    assert.equal(tenders.filter((hull) => hull.role === 'tender').length, 3, '§8: still three');
  });
});

describe('the water a mission made habitable — docs/mission-deep-furrow.md §4.1', () => {
  /**
   * The headline claim, played rather than read: a PR-2 hull at 2,200 m in the
   * standing furrow, and the same hull in the same water one region east.
   *
   * The seat is at the Foot, so the hulls have to be driven down — which is
   * also the only way to assert §4's other half, that the descent is two legs
   * and the second one arrives on ground that holds.
   */
  /** The player's three tenders, by the hull the roster gives them. */
  function tenderEids(match: Match): number[] {
    return hulls(match.world).filter(
      (eid) => Owner.slot[eid] === PLAYER && Unit.kind[eid] === UnitKind.Harvester
    );
  }

  it('crushes a tender on the bare rock and holds the same tender in the furrow', () => {
    // The route is §4's own, and the test plays it rather than teleporting:
    // dive at the mouth where nothing coils (820 m from either wall, ratio
    // 43.3 against a Hollow's Interest of 45), run down the middle at 1,750 m
    // where a tender at cruise reads 34.9, and dive again over the garden.
    // Then two hulls part: one stands on the ten-year ground and one on the
    // bare rock 875 m east of it, at the same depth, in the same band.
    const match = furrowMatch();
    const order = (tick: number, act: (eids: number[]) => void) => {
      if (match.world.tick === tick) act(tenderEids(match));
    };
    for (let tick = 0; tick <= T(3); tick++) {
      order(T(0, 1), (eids) => {
        for (const eid of eids) match.orderMove(PLAYER, eid, MOUTH.x, MOUTH.y, false);
      });
      order(T(0, 12), (eids) => {
        for (const eid of eids) {
          assert.ok(match.orderDepth(PLAYER, eid, 1750), '§4: the first leg of the descent');
        }
      });
      order(T(0, 35), (eids) => {
        for (const eid of eids) match.orderMove(PLAYER, eid, GARDEN_MID.x, GARDEN_MID.y, false);
      });
      order(T(1, 25), (eids) => {
        match.orderMove(PLAYER, eids[0]!, GARDEN.x, GARDEN.y, false);
        match.orderMove(PLAYER, eids[1]!, SOWING.x, SOWING.y, false);
      });
      order(T(1, 50), (eids) => {
        for (const eid of eids) {
          assert.ok(match.orderDepth(PLAYER, eid, 2200), '§4: and the second, over the furrow');
        }
      });
      match.update(STEP_MS);
      match.takeMissionView();
    }

    const standing = region('standing-furrow');
    const inside = (x: number, y: number) =>
      x >= standing.x &&
      x <= standing.x + standing.widthM &&
      y >= standing.y &&
      y <= standing.y + standing.heightM;
    let inGarden = 0;
    let onRock = 0;
    for (const eid of tenderEids(match)) {
      const x = Position.x[eid]!;
      const y = Position.y[eid]!;
      assert.equal(Pressure.rating[eid], HARVESTER.pressureRating, 'unrefit, all the way down');
      if (inside(x, y)) {
        inGarden++;
        assert.equal(Pressure.bonus[eid], 1, '§4: the ground holds a hull standing on it');
        assert.equal(
          (Pressure.rating[eid] ?? 0) + (Pressure.bonus[eid] ?? 0),
          requiredPressureRating(2200),
          '§4: one band is exactly what this water asks for'
        );
        assert.equal(Pressure.unhealable[eid], 0, '§4: "Inside the furrow it pays nothing"');
      } else if (x > standing.x + standing.widthM) {
        onRock++;
        assert.equal(
          Pressure.bonus[eid],
          0,
          '§4: the second furrow is not rated before it is sown'
        );
        assert.ok(
          (Pressure.unhealable[eid] ?? 0) > 0,
          '§4: every second on unseeded ground is paid for at four points of hull'
        );
      }
    }
    assert.ok(inGarden >= 1, 'no tender reached the standing furrow');
    assert.equal(onRock, 1, 'exactly one tender was sent onto the bare rock');
  });

  it('rates the ten-year ground alone, and never both furrows', () => {
    // §11's most consequential region decision, asserted as data because a
    // grant on `the-furrows` would rate the second furrow before it is sown
    // and take the four a second out of the sowing — which is the mission.
    assert.equal(region('standing-furrow').pressureBonus, 1);
    assert.equal(region('the-furrows').pressureBonus, undefined, '§11: deliberately not this one');
    assert.equal(region('second-furrow').pressureBonus, undefined, '§4: not until it is sown');
    assert.equal(region('the-foot').pressureBonus, undefined);
    // One band, never two — and the Spire's is the same one, resolved as a max.
    assert.equal(STRUCTURE_AURAS.SOUNDING_SPIRE.PR_BONUS, 1);
    assert.deepEqual(
      [region('standing-furrow').x, region('standing-furrow').widthM],
      [1250, 1000],
      '§11: the 204 PC ground, and not the 1,500 m of both'
    );
  });

  it('turns the ground and grants it in one beat, on the sowing', () => {
    // §4.3 and §13's headline row: `biome` and `pressureBonus` on one `ground`
    // beat, keyed on the sounding. Either half alone is a different mission —
    // without the paint the water still carries, and without the grant "the
    // night is a crush ledger".
    const ground = SEEDING_DEEP_FURROW.conditionalBeats!.find((beat) => beat.kind === 'ground')!;
    assert.equal(ground.kind === 'ground' ? ground.region : '', 'second-furrow');
    assert.equal(ground.kind === 'ground' ? ground.biome : undefined, Biome.KelpForest);
    assert.equal(ground.kind === 'ground' ? ground.pressureBonus : undefined, 1);
    assert.equal(
      ground.kind === 'ground' ? ground.floorM : 0,
      undefined,
      '§4: the floor does not move'
    );
    assert.deepEqual(ground.when, { kind: 'sound', count: 1 });
    assert.equal(ground.choiceGroup, undefined, '§9: no group — none of the three retires another');
  });

  it('reads twenty-five while the seed goes in and seven once the ground has turned', () => {
    // §4.3's own sentence, and the only place in the document where the same
    // pair is priced through two different waters: "25.5 while the seed goes
    // in, 6.85 on a tender idling where it went in". The repaint is applied to
    // a copy of the terrain rather than to the shipped map, so this test says
    // what the beat does without any mission having run.
    const before = terrain.pathPropagation(SOWING.x, SOWING.y, SILL.x, SILL.y);
    near(before, 1.6, 0.001, '§6: the sowing to the sill, all trench');
    const sown = terrainFor(ANHOLT_FURROW);
    const second = region('second-furrow');
    sown.fillGround(second.x, second.y, second.widthM, second.heightM, {
      biome: Biome.KelpForest,
    });
    const after = sown.pathPropagation(SOWING.x, SOWING.y, SILL.x, SILL.y);
    near(after, 1.08, 0.005, '§6: 1.08 once the ground has turned');
    const distance = Math.hypot(SILL.x - SOWING.x, SILL.y - SOWING.y);
    near(Math.round(distance), 884, 1, '§6: 884 m');
    near(detectionRatio(45, before, distance, SUBMERSIBLE.hyd), 25.5, 0.1, '§6: the sowing');
    near(detectionRatio(18, after, distance, SUBMERSIBLE.hyd), 6.85, 0.1, '§6: the sown furrow');
  });
});

describe('what the sill hears — docs/mission-deep-furrow.md §6', () => {
  it('walks four path means over the cells, and the garden is on three of them', () => {
    // §7's central claim about this map, and the reason §13 calls the plan's
    // arithmetic a finding: no cross-region pair here is priced at the water
    // either end stands in, because the furrow lies on the line between the
    // cleft and the sill and takes a third of it down to 0.55.
    const walk = (a: Pair, b: Pair) => terrain.pathPropagation(a.x, a.y, b.x, b.y);
    near(walk(SOWING, FOOT), 1.53, 0.01, '§7: the sowing to home water');
    near(walk(MOUTH, SILL), 1.25, 0.005, '§7: the mouth to the sill');
    near(walk(THROAT, SILL), 1.15, 0.005, '§7: the throat to the sill');
    near(walk(GARDEN, SILL), 0.9, 0.005, '§7: the garden to the sill');
    assert.ok(
      walk(GARDEN, SILL) < PROPAGATION_FACTOR[Biome.AbyssalTrench],
      '§7: "the garden is acoustic cover for the water above it as well as for the hulls in it"'
    );
  });

  it('enters the day at the Foot as nothing, and the dive from its first second', () => {
    assert.equal(SUBMERSIBLE.hyd, 85, '§6: the observer’s ears');
    near(ratio(HARVESTER.sigIdle, FOOT, SILL, SUBMERSIBLE.hyd), 0.44, 0.01, '§6: the Foot, idle');
    assert.ok(
      ratio(HARVESTER.sigIdle, FOOT, SILL, SUBMERSIBLE.hyd) < TIER_THRESHOLD_MULTIPLIER.CONTACT,
      '§6: nothing. The Foot is a layer up and 2,500 m off'
    );
    near(
      rangeAt(
        HARVESTER.sigIdle,
        terrain.pathPropagation(FOOT.x, FOOT.y, SILL.x, SILL.y) * thermoclineFactor(900, 2400),
        SUBMERSIBLE.hyd,
        TIER_THRESHOLD_MULTIPLIER.CONTACT
      ),
      1504,
      1,
      '§6: a Contact at that figure reaches 1,504 m'
    );
    // The dive, twice: through the layer at 2.14, and in the duct at 7.14.
    near(ratio(DEPTH.DESCENT_SIG, MOUTH, SILL, SUBMERSIBLE.hyd), 2.14, 0.01, '§6: a Bearing');
    near(ratio(DEPTH.DESCENT_SIG, MOUTH_IN_DUCT, SILL, SUBMERSIBLE.hyd), 7.14, 0.01, '§6: Track');
    assert.equal(thermoclineFactor(MOUTH.depthM, SILL.depthM), 0.3, '§6: across the layer');
    assert.equal(thermoclineFactor(MOUTH_IN_DUCT.depthM, SILL.depthM), 1, '§6: in the duct');
    // "from its fifth second" — 900 m plus five seconds of descent is inside
    // the duct's top, which is what makes the pair factor 1.0 there.
    assert.ok(900 + 5 * DEPTH.DESCENT_RATE_MPS >= 1100, '§6: in the duct by the fifth second');
    assert.ok(900 + 4 * DEPTH.DESCENT_RATE_MPS < 1100, 'and not by the fourth');
  });

  it('hears the garden, the sowing, the ping and the cleft waking', () => {
    near(ratio(HARVESTER.sigIdle, GARDEN, SILL, SUBMERSIBLE.hyd), 8.87, 0.02, '§6: the garden');
    near(ratio(45, SOWING, SILL, SUBMERSIBLE.hyd), 25.5, 0.05, '§6: it hears the seed go in');
    near(ratio(95, GARDEN_MID, SILL, SUBMERSIBLE.hyd), 52.7, 0.05, '§6: a ping from the furrow');
    near(
      ratio(HOLLOW.sigActive, { x: 1900, y: 900, depthM: 1700 }, SILL, SUBMERSIBLE.hyd),
      7.84,
      0.02,
      '§6: a Hollow striking in the throat, 15:00'
    );
    // §6's last row, and the reason the mission bothers: everything above is
    // Track, and the observer never once closes on any of it.
    for (const claimed of [8.87, 25.5, 52.7, 7.84]) {
      assert.ok(claimed >= TIER_THRESHOLD_MULTIPLIER.TRACK, 'entered as Track');
    }
  });

  it('would hand the sill a Track on the garden if the bloom-bed still stood in it', () => {
    // §6's owned dishonesty, kept as an assertion rather than as a comment,
    // because it is why this literal seats no structure: a Sounding Spire
    // whose grant is load-bearing sings at 80, and at 693 m through 0.90 that
    // is a Track on the one thing the garden is supposed to have made quiet.
    const bed = { x: 1700, y: 2125, depthM: 2200 };
    const spire = structureStatsFor(StructureKind.SoundingSpire);
    assert.equal(spire.sigActive, 80, '§6: a Spire whose grant is load-bearing sings at 80');
    near(
      ratio(spire.sigActive, bed, SILL, SUBMERSIBLE.hyd),
      37.6,
      0.1,
      '§6: the format, not the water'
    );
    assert.ok(
      !player.units.some((unit) => unit.tag === 'bloom-bed'),
      'the bed is not a hull either'
    );
    assert.equal(
      (player.structures ?? []).filter((s) => s.kind === StructureKind.SoundingSpire).length,
      0,
      '§13: the approximation stood “until the row lands”, and the row has landed'
    );
  });
});

describe('what the day hears — docs/mission-deep-furrow.md §7', () => {
  it('hears nothing of the sill from home, and the sill from the throat', () => {
    assert.equal(SCOUT.hyd, 70);
    near(ratio(SUBMERSIBLE.sigIdle, SILL, FOOT, SCOUT.hyd), 0.45, 0.01, '§7: nothing, from home');
    near(ratio(SUBMERSIBLE.sigIdle, SILL, THROAT, SCOUT.hyd), 2.47, 0.01, '§7: a Bearing');
    near(ratio(SUBMERSIBLE.sigIdle, SILL, GARDEN_MID, SCOUT.hyd), 10.0, 0.05, '§7: Track');
    near(
      ratio(SUBMERSIBLE.sigIdle, SILL, GARDEN_MID, HARVESTER.hyd),
      4.31,
      0.02,
      '§7: even a tender has it named from the garden'
    );
    // §7's all-trench counterfactual, which is what the garden buys the water
    // above it: Contact, Classification and Track, in the document's order.
    const trench = PROPAGATION_FACTOR[Biome.AbyssalTrench];
    assert.deepEqual(
      [
        rangeAt(SUBMERSIBLE.sigIdle, trench, SCOUT.hyd, TIER_THRESHOLD_MULTIPLIER.CONTACT),
        rangeAt(SUBMERSIBLE.sigIdle, trench, SCOUT.hyd, TIER_THRESHOLD_MULTIPLIER.CLASSIFICATION),
        rangeAt(SUBMERSIBLE.sigIdle, trench, SCOUT.hyd, TIER_THRESHOLD_MULTIPLIER.TRACK),
      ],
      [3787, 2136, 1592],
      '§7: all-trench the tiers would stand here, and the garden is why they do not'
    );
    // 13:00, going below: the watch hears it leave.
    near(
      ratio(SUBMERSIBLE.sigCruise, BELOW, GARDEN_MID, SCOUT.hyd),
      9.8,
      0.05,
      '§7: it goes below'
    );
  });

  it('completes §7’s home-water table — the sowing heard up the cleft, and the cleft waking', () => {
    // The two rows of §7's first table that are not the sill's and not the
    // Drift's, and §13 asks for every figure in §6 and §7 re-derived rather
    // than most of them: what home hears of the work, and what home hears of
    // the doorway closing behind the hulls that stayed.
    //
    // The sowing, from home water: a Bearing and no more. "The plateau hears
    // that the seed is going in and cannot hear whether it takes" — the whole
    // of §4.4 in one ratio, and it is the layer that does it.
    near(terrain.pathPropagation(SOWING.x, SOWING.y, FOOT.x, FOOT.y), 1.53, 0.01, '§7: the walk');
    assert.equal(thermoclineFactor(SOWING.depthM, FOOT.depthM), 0.3, '§7: across the layer');
    near(Math.round(Math.hypot(FOOT.x - SOWING.x, FOOT.y - SOWING.y)), 1976, 1, '§7: 1,976 m');
    const sowingHeard = ratio(45, SOWING, FOOT, SCOUT.hyd);
    near(sowingHeard, 1.66, 0.01, '§7: a Bearing, and the plateau cannot hear whether it takes');
    assert.ok(
      sowingHeard >= TIER_THRESHOLD_MULTIPLIER.BEARING &&
        sowingHeard < TIER_THRESHOLD_MULTIPLIER.CLASSIFICATION,
      '§7: a Bearing — no more, and not nothing'
    );
    // A Hollow striking at the throat's centre at 15:00, heard from home
    // water: Track, across the layer, at 650 m. "A watch that went home hears
    // the doorway close behind the ones that stayed."
    const centre = { x: 2000, y: 900, depthM: HOLLOW.workingDepthM };
    near(terrain.pathPropagation(centre.x, centre.y, FOOT.x, FOOT.y), 1.4, 0.01, '§7: the walk');
    const waking = ratio(HOLLOW.sigActive, centre, FOOT, SCOUT.hyd);
    near(waking, 12.0, 0.05, '§7: the cleft waking is heard from home water');
    assert.ok(waking >= TIER_THRESHOLD_MULTIPLIER.TRACK, '§7: Track');
  });

  it('gives the watch a bearing on each wall from the middle of the road', () => {
    // §7's "the Drift's own Silent Running, priced at three, and exactly
    // enough to know where not to dive" — and the tender's deafness beside it,
    // which is why the watch is the day's only ears.
    assert.equal(HOLLOW.sigIdle, 3);
    near(
      ratio(HOLLOW.sigIdle, WEST_WALL_HOLLOW, THROAT, SCOUT.hyd),
      2.29,
      0.01,
      '§7: a bearing from the throat’s middle'
    );
    const trench = PROPAGATION_FACTOR[Biome.AbyssalTrench];
    assert.deepEqual(
      [
        rangeAt(HOLLOW.sigIdle, trench, SCOUT.hyd, TIER_THRESHOLD_MULTIPLIER.CONTACT),
        rangeAt(HOLLOW.sigIdle, trench, SCOUT.hyd, TIER_THRESHOLD_MULTIPLIER.BEARING),
        rangeAt(HOLLOW.sigIdle, trench, SCOUT.hyd, TIER_THRESHOLD_MULTIPLIER.CLASSIFICATION),
      ],
      [1090, 846, 615],
      '§7: Tier 1 1,090 m · Bearing 846 · Classification 615'
    );
    assert.equal(
      rangeAt(HOLLOW.sigIdle, trench, HARVESTER.hyd, TIER_THRESHOLD_MULTIPLIER.CONTACT),
      642,
      '§7: a tender in the middle hears nothing of either'
    );
    assert.equal(
      rangeAt(HOLLOW.sigActive, trench, SCOUT.hyd, TIER_THRESHOLD_MULTIPLIER.CONTACT),
      7090,
      '§7: a strike is everywhere on the map'
    );
    assert.equal(rangeAt(45, trench, SCOUT.hyd, TIER_THRESHOLD_MULTIPLIER.TRACK), 2491, '§7');
    assert.equal(rangeAt(45, trench, HARVESTER.hyd, TIER_THRESHOLD_MULTIPLIER.TRACK), 1467, '§7');
  });

  it('stops home’s own sound in the duct', () => {
    // §7's last row, and the layer's whole argument said from the other side:
    // the pack is Classification at the Foot all day and a bare Contact at the
    // throat, and the garden never hears it at all.
    near(ratio(DRAYMAW.sigIdle, PACK, FOOT, SCOUT.hyd), 3.25, 0.01, '§7: the sound of home');
    near(ratio(DRAYMAW.sigIdle, PACK, THROAT, SCOUT.hyd), 1.03, 0.01, '§7: a bare Contact');
    near(ratio(DRAYMAW.sigIdle, PACK, GARDEN_MID, SCOUT.hyd), 0.5, 0.01, '§7: and nothing here');
    assert.ok(
      ratio(DRAYMAW.sigIdle, PACK, GARDEN_MID, SCOUT.hyd) < TIER_THRESHOLD_MULTIPLIER.CONTACT
    );
  });

  it('prices the walls’ schedule the way §4 and §7 price it', () => {
    // The Drift's half of the same table: where a dive coils a Hollow, where
    // it is struck, and why the mouth and the middle are the two answers.
    const trench = PROPAGATION_FACTOR[Biome.AbyssalTrench];
    const at = (sig: number, threshold: number) => rangeAt(sig, trench, HOLLOW.hyd, threshold);
    assert.equal(at(DEPTH.DESCENT_SIG, HOLLOW.interest), 800, '§7: a dive coils from 800 m');
    assert.equal(at(DEPTH.DESCENT_SIG, HOLLOW.commit), 607, '§7: Commit-loud from 607 m');
    assert.equal(at(HARVESTER.sigCruise, HOLLOW.interest), 554);
    assert.equal(at(HARVESTER.sigIdle, HOLLOW.interest), 336);
    assert.equal(at(95 * 3, HOLLOW.commit), 1434, '§3: a ping is Commit-loud from 1,434 m');
    // §3: and the two walls stand 1,300 m apart, so a ping between them is
    // Commit-loud to both at once.
    assert.equal(2650 - 1350, 1300, '§11: the walls');
    assert.ok(at(95 * 3, HOLLOW.commit) > 1300 / 2 + 650);
    // §4's three standings: the mouth coils nothing, the middle coils both and
    // is struck by neither, and a wall is a bite.
    const fromWall = Math.hypot(MOUTH.x - 1350, MOUTH.y - 1000);
    near(fromWall, 820, 1, '§4: the mouth’s edge, 820 m from either');
    assert.ok(
      detectionRatio(DEPTH.DESCENT_SIG, trench, fromWall, HOLLOW.hyd) < HOLLOW.interest,
      '§4: a dive at the mouth is not even coiled'
    );
    near(detectionRatio(DEPTH.DESCENT_SIG, trench, fromWall, HOLLOW.hyd), 43.3, 0.1, '§4');
    assert.ok(
      detectionRatio(HARVESTER.sigCruise, trench, 650, HOLLOW.hyd) < HOLLOW.interest,
      '§7: a tender crossing the middle at 40 reads 34.9, under Interest'
    );
    near(detectionRatio(HARVESTER.sigCruise, trench, 650, HOLLOW.hyd), 34.9, 0.05, '§7');
    // §7: the sowing itself is below Interest to the nearer wall, 1,125 m off.
    const fromEast = Math.hypot(SOWING.x - 2650, SOWING.y - 1000);
    near(fromEast, 1125, 1, '§7: 1,125 m from the eastern wall');
    near(detectionRatio(45, trench, fromEast, HOLLOW.hyd), 16.3, 0.05, '§7: below Interest');
    // §7: under kelp a silent tender cannot spring a Hollow at any range.
    const kelp = PROPAGATION_FACTOR[Biome.KelpForest];
    assert.ok(
      detectionRatio(4.5, kelp, 1, HOLLOW.hyd) < HOLLOW.interest,
      '§7: 26.9 at point blank'
    );
    assert.equal(rangeAt(HARVESTER.sigIdle, kelp, HOLLOW.hyd, HOLLOW.commit), 131, '§7');
    assert.equal(rangeAt(HARVESTER.sigCruise, kelp, HOLLOW.hyd, HOLLOW.commit), 216, '§7');
    // And the fact that makes those three numbers moot: the garden is fifty
    // metres under the floor of the band that hunts.
    assert.equal(HOLLOW.workingDepthM + HOLLOW.depthBandM, 2150, '§1: the Hollow’s band ends here');
    assert.equal(2200 - 2150, 50, '§1: fifty metres under the floor of the last band that hunts');
  });
});

describe('the objective, as docs/mission-deep-furrow.md §8 chooses it', () => {
  it('decides the count by the sowing and the night, and reads the people out beneath', () => {
    const terminal = SEEDING_DEEP_FURROW.objectives.filter((o) => o.terminal === true);
    assert.deepEqual(
      terminal.map((o) => o.id),
      ['sown', 'tended'],
      '§8: two terminal rows'
    );
    for (const objective of terminal) {
      assert.notEqual(objective.keystone, true, '§8: no keystone, deliberately');
      assert.ok(objective.reading !== undefined);
    }
    assert.deepEqual(byId('sown').predicate, { kind: 'sound', count: 1 });
    assert.deepEqual(byId('tended').predicate, {
      kind: 'extract',
      role: 'tender',
      region: 'the-furrows',
      count: 2,
    });
    assert.deepEqual(byId('the-day').predicate, { kind: 'survive', role: 'tender', count: 3 });
    for (const objective of SEEDING_DEEP_FURROW.objectives) {
      assert.equal(objective.initial, ObjectiveStatus.Pending, `${objective.id}: opens answered`);
    }
    assert.notEqual(byId('the-day').terminal, true, '§8: read out, never ranked');
    assert.equal(byId('the-day').markerId, undefined, '§8: no marker');
    assert.match(byId('sown').reading!.met, /^Two furrows\./);
    assert.match(byId('tended').reading!.unmet, /^Fewer than two slept below\./);
  });

  it('runs its length, because both terminal rows can be met on the 15:30 pass', () => {
    // §8's own argument for the flag, restated as arithmetic: *tended* is
    // revealed at 15:30 and a day that sowed by 09:00 meets both rows on that
    // pass. Without the flag the court's rule closes the tide there — before
    // the Hollows have gone quiet, and three minutes early.
    assert.equal(SEEDING_DEEP_FURROW.runsItsLength, true);
    assert.equal(byId('tended').revealAtTick, T(15, 30));
    const resolve = SEEDING_DEEP_FURROW.beats.find((beat) => beat.kind === 'resolve')!;
    assert.equal(resolve.atTick, T(18), '§9: the tide turns at 18:00');
    assert.equal((resolve.atTick - T(15, 30)) / SIM.TICK_HZ, 150, '§8: two and a half minutes');
  });

  it('reveals *tended* on the beat that releases the Hollows, and not before', () => {
    // §8's roll idiom. `extract` is not standing and a Met non-standing row
    // never re-derives, so a *tended* revealed at 00:00 would latch Met at
    // about 02:00 and read "it's a garden" over a day that went home.
    assert.ok(
      SEEDING_DEEP_FURROW.beats.some((beat) => beat.atTick === T(15, 30) && beat.kind === 'say'),
      '§9: the watch says there is room on the tick the row appears'
    );
    assert.equal(byId('sown').revealAtTick, undefined, '§8: sown is shown from 00:00');
    assert.equal(byId('the-day').revealAtTick, undefined);
    // §8's residual, re-derived leg by leg from the document's own three
    // figures rather than from a route of the test's choosing: "thirty seconds
    // to the top of the garden's water, thirty-nine up the throat silent,
    // fifty-seven to the Foot". The legs are sequential because the floors
    // step — a hull at 2,200 m is below the cleft's 1,800 and cannot move
    // north until it has climbed, and it cannot enter the Foot's 900 m water
    // until it has climbed again.
    // The throat's length is read off the painted ground down the road's
    // middle: the run of cells on the cleft's 1,800 m floor.
    let cleftM = 0;
    for (let y = ANHOLT_FURROW.cellM / 2; y < ANHOLT_FURROW.heightM; y += ANHOLT_FURROW.cellM) {
      if (terrain.floorAt(THROAT.x, y) === 1800) cleftM += ANHOLT_FURROW.cellM;
    }
    assert.equal(cleftM, 1250, '§11: the throat is the cleft’s own height');
    const climbGarden = (2200 - 1750) / DEPTH.ASCENT_RATE_MPS;
    const throatRun = cleftM / (HARVESTER.speed * SILENT_RUNNING.PELAGIA_SPEED_MULTIPLIER);
    const climbThroat = (1750 - 900) / DEPTH.ASCENT_RATE_MPS;
    near(climbGarden, 30, 0.1, '§8: thirty seconds to the top of the garden’s water');
    near(throatRun, 39, 0.1, '§8: thirty-nine up the throat silent — the cleft’s own 1,250 m');
    near(climbThroat, 57, 0.5, '§8: fifty-seven to the Foot');
    // And the figure the whole row hangs on: the window between the reveal and
    // the tide, less the trip home, is the number §8 prints. A residual that
    // quietly grew would mean a plateau could be read as having stayed with
    // minutes to spare, which is the reading §8 argues is worse than this one.
    const home = climbGarden + throatRun + climbThroat;
    near(home, 125.7, 0.5, '§8: a day that leaves the garden at 15:54 is home by 18:00');
    near(
      (T(18) - T(15, 30)) / SIM.TICK_HZ - home,
      24,
      0.5,
      '§8: a twenty-four-second window in which a plateau can read as having stayed and be gone'
    );
  });

  it('scores nothing of *tended* before 15:30, with two tenders standing in the furrows', () => {
    // The trap the reveal exists for, played rather than reasoned about.
    // `extract` is not standing, so a row that latched Met at 02:00 would still
    // read Met at the tide over a day that went home at 15:30 — and the only
    // thing between the literal and that reading is `revealAtTick`. So the
    // assertion is that the row is not on the wire at all before its beat, and
    // that its marker is not either (`projectMissionView` ships a marker only
    // while an objective naming it is revealed).
    const match = furrowMatch();
    const tenderEids = () =>
      hulls(match.world).filter(
        (eid) => Owner.slot[eid] === PLAYER && Unit.kind[eid] === UnitKind.Harvester
      );
    let sawTendedEarly = false;
    let sawMarkerEarly = false;
    let revealedAtTick = -1;
    for (let tick = 0; tick <= T(15, 30); tick++) {
      const now = match.world.tick;
      const eids = tenderEids();
      if (now === T(0, 1)) for (const eid of eids) match.orderMove(PLAYER, eid, MOUTH.x, MOUTH.y);
      if (now === T(0, 12)) for (const eid of eids) match.orderDepth(PLAYER, eid, 1750);
      if (now === T(0, 40)) {
        for (const eid of eids) match.orderMove(PLAYER, eid, GARDEN.x, GARDEN.y);
      }
      if (now === T(1, 30)) for (const eid of eids) match.orderDepth(PLAYER, eid, 2200);
      match.update(STEP_MS);
      const view = match.takeMissionView();
      if (view === null) continue;
      const tended = view.objectives.find((o) => o.id === 'tended');
      if (tended !== undefined) {
        if (view.tick < T(15, 30)) sawTendedEarly = true;
        else if (revealedAtTick < 0) revealedAtTick = view.tick;
      }
      if (view.tick < T(15, 30) && view.markers.some((marker) => marker.id === 'the-furrows')) {
        sawMarkerEarly = true;
      }
    }
    // The premise of the trap: the hulls really are in the region the row
    // counts, and have been since about 02:00.
    const both = region('the-furrows');
    const inside = tenderEids().filter(
      (eid) =>
        Position.x[eid]! >= both.x &&
        Position.x[eid]! <= both.x + both.widthM &&
        Position.y[eid]! >= both.y &&
        Position.y[eid]! <= both.y + both.heightM
    );
    assert.ok(inside.length >= 2, '§8: two tenders are standing in the furrows well before 15:30');
    assert.equal(sawTendedEarly, false, '§8: not scored, and not shown, before the roll');
    assert.equal(sawMarkerEarly, false, '§8: and the marker it names stays off the wire with it');
    assert.equal(revealedAtTick, T(15, 30), '§8: revealed on the beat, and on that beat');
  });

  it('reads all three of Marr’s results, and lets a plateau that planted nothing be a result', () => {
    assert.match(SEEDING_DEEP_FURROW.epilogue[MissionOutcome.Complete], /^It's two furrows/);
    assert.match(SEEDING_DEEP_FURROW.epilogue[MissionOutcome.Partial], /^One of the two\./);
    assert.match(SEEDING_DEEP_FURROW.epilogue[MissionOutcome.Lost], /^The rock's still bare/);
    assert.match(
      SEEDING_DEEP_FURROW.epilogue[MissionOutcome.Lost],
      /the ledger that doesn't heal/,
      '§8: the one cost in this mission that makes no sound at all'
    );
    // §8: a plateau that plants nothing and sleeps in the garden it has is a
    // Partial rather than a Lost, and that is what "no keystone" buys.
    assert.ok(
      SEEDING_DEEP_FURROW.objectives.every((o) => o.keystone !== true),
      '§8: a keystone on *sown* would tell the player what a garden is for'
    );
  });
});

describe('the beats, as docs/mission-deep-furrow.md §9 times them', () => {
  const beats = SEEDING_DEEP_FURROW.beats;
  const says = beats.filter((beat) => beat.kind === 'say');

  it('places the walls, the crop and the lanes at 00:00, driven nowhere', () => {
    const creatures = beats.filter((beat) => beat.kind === 'creature' && beat.atTick === 0);
    assert.equal(creatures.length, 6, '§5: two Hollows, three clusters and a pack');
    for (const beat of creatures) {
      if (beat.kind !== 'creature') continue;
      assert.equal(beat.loud, false, 'a coiled animal is a precursor to nothing');
      assert.equal(beat.untilTick, 0, '§9: driven nowhere');
      assert.deepEqual(beat.driveTo, { x: beat.spawnAt!.x, y: beat.spawnAt!.y });
      // §13, and the trap the format survey names: a placed creature holds its
      // species' working depth, not its authored spawn depth — so the two have
      // to be the same number or the animals are not where §4 prices them.
      assert.equal(
        beat.spawnAt!.depthM,
        faunaStatsFor(beat.species!).workingDepthM,
        `${beat.tag}: authored at ${beat.spawnAt!.depthM} m and held at its species’ own`
      );
    }
    const species = creatures.map((beat) => (beat.kind === 'creature' ? beat.species : undefined));
    assert.equal(species.filter((s) => s === FaunaSpecies.Hollow).length, 2);
    assert.equal(species.filter((s) => s === FaunaSpecies.Tetherjelly).length, 3);
    assert.equal(species.filter((s) => s === FaunaSpecies.Draymaw).length, 1);
    assert.equal(HOLLOW.workingDepthM, 1700, '§11: over the cleft’s 1,800');
    assert.equal(faunaStatsFor(FaunaSpecies.Tetherjelly).workingDepthM, 1200, '§11: the duct');
    assert.equal(DRAYMAW.workingDepthM, 900, '§11: the Foot’s side of the layer');
  });

  it('wakes the cleft at 15:00 and releases it at 15:30, with the depth on the beat', () => {
    const drive = beats.filter((beat) => beat.kind === 'creature' && beat.atTick === T(15));
    assert.equal(drive.length, 2, '§9: both Hollows off the walls');
    for (const beat of drive) {
      if (beat.kind !== 'creature') continue;
      assert.equal(beat.loud, true, '§9: the loud beat the close is measured from');
      assert.equal(beat.untilTick, T(15, 30), '§9: thirty seconds, and no beat releases them');
      // §13 (#349): a driven creature holds the commitment's depth, so the
      // beat says how deep it runs rather than leaving it to the species.
      assert.equal(beat.driveTo.depthM, HOLLOW.workingDepthM, '§9: 1,700 m, on the beat');
      assert.equal(beat.driveTo.y, 900, '§9: the throat’s centre');
      assert.equal(beat.spawnAt, undefined, 'the same animals, not two more');
    }
    assert.deepEqual(
      drive.map((beat) => (beat.kind === 'creature' ? beat.driveTo.x : 0)).sort(),
      [1900, 2100],
      '§9: a hundred metres either side of the road’s centre'
    );
    // §8: the telegraph is not owed to a conclusion and is paid anyway.
    const resolve = beats.find((beat) => beat.kind === 'resolve')!;
    assert.equal(resolve.kind === 'resolve' ? resolve.conclusion : undefined, true);
    assert.equal(
      (resolve.atTick - T(15)) / SIM.TICK_HZ,
      3 * MISSION.FAILURE_TELEGRAPH_S,
      '§8: three minutes ahead of the tide, against §10’s sixty seconds'
    );
  });

  it('sends the observer down the sill at 13:00, and never up it', () => {
    const move = beats.find((beat) => beat.kind === 'move')!;
    assert.equal(move.atTick, T(13), '§6: at 13:00 it moves');
    assert.equal(move.kind === 'move' ? move.tag : '', 'observer');
    assert.deepEqual(
      move.kind === 'move' ? [move.x, move.y, move.depthM] : [],
      [2000, 2950, 2400],
      '§6: from 2000, 2750 to 2000, 2950, at 2,400 m'
    );
    // §6's whole point about the transit, as geometry: it ends further from
    // every hull the player owns than it started. Nothing scripted on this map
    // ever approaches the day.
    const before = Math.hypot(SILL.x - GARDEN_MID.x, SILL.y - GARDEN_MID.y);
    const after = Math.hypot(BELOW.x - GARDEN_MID.x, BELOW.y - GARDEN_MID.y);
    assert.ok(after > before, '§6: down the sill, not up it');
    assert.equal(beats.filter((beat) => beat.kind === 'move').length, 1, '§6: one transit');
  });

  it('speaks §12’s voices, at §9’s ticks, in §9’s order', () => {
    assert.deepEqual(
      says.map((beat) => `${beat.atTick / SIM.TICK_HZ}:${beat.kind === 'say' ? beat.speaker : ''}`),
      [
        '0:The watch',
        '30:Tidespeaker Ysolde Marr',
        '780:The watch',
        '930:The watch',
        '1080:Tidespeaker Ysolde Marr',
      ],
      '§9: the clock, and §12: the voices'
    );
    // §12, verbatim on the sentences the document argues about by name.
    const text = (tick: number) => {
      const beat = says.find((b) => b.atTick === tick)!;
      return beat.kind === 'say' ? beat.text : '';
    };
    assert.match(text(0), /Home can't hear it and it can't hear home/, '§12: the two maps');
    assert.match(text(T(0, 30)), /We're saying "like"\.$/, '§12: the coda refuses the imperative');
    assert.match(text(T(15, 30)), /We're saying both are room\.$/, '§12: the hardest sentence');
    assert.match(text(T(18)), /^I opposed it\./, '§12: said aloud, and she should not');
  });

  it('hangs two lines on the garden, one on the seed and three beats on the sowing', () => {
    const conditionals = SEEDING_DEEP_FURROW.conditionalBeats!;
    assert.equal(conditionals.length, 6, '§9: six beats fire on a condition');
    assert.deepEqual(
      conditionals.map((beat) => beat.kind),
      ['say', 'say', 'say', 'ground', 'say', 'say'],
      '§9: two in the garden, the seed’s step, the repaint, and two lines on it'
    );
    // §9, #2600: the two that were on the clock, and were said over whoever had not come.
    const inGarden = conditionals.slice(0, 2).map((beat) => ({
      who: beat.kind === 'say' ? beat.speaker : '',
      when: beat.when,
      from: beat.notBeforeTick,
    }));
    assert.deepEqual(inGarden, [
      {
        who: 'Bloomwright Sefa Anholt',
        when: { kind: 'extract', role: 'tender', region: 'standing-furrow', count: 1 },
        from: undefined,
      },
      {
        who: 'The observer, for those below',
        when: { kind: 'extract', role: 'tender', region: 'the-furrows', count: 3 },
        from: T(5),
      },
    ]);
    const said = conditionals.map((beat) => (beat.kind === 'say' ? beat.text : ''));
    assert.match(said[0]!, /Hear it a minute before anybody says anything about it/, '§12');
    assert.match(said[1]!, /^Three, at the band's depth/, '§12: as many as it waited for');
    assert.match(said[1]!, /It has been heard since 205/, '§12: the passive doing the work');
    for (const beat of conditionals.slice(3)) {
      assert.deepEqual(beat.when, { kind: 'sound', count: 1 });
      assert.equal(beat.choiceGroup, undefined, '§9: no group — none of them retires another');
    }
    // Neither condition is true on the first pass, which is the trap a
    // conditional beat sets: `sound` is zero at tick zero, and the sower is at
    // the Foot rather than on the rock.
    assert.equal(tenders[0]!.tag, 'sower');
    assert.equal(tenders[0]!.x, 2000);
    assert.equal(tenders[0]!.y, 250);
    const second = region('second-furrow');
    assert.ok(tenders[0]!.y < second.y, 'the sower does not open standing in the second furrow');
  });
});

describe('the Furrow, as docs/mission-deep-furrow.md §11 paints it', () => {
  it('is a mission map, one seat, and not in the public catalogue', () => {
    assert.equal(ANHOLT_FURROW.seats, 1);
    assert.equal(mapById('anholt-furrow'), undefined, 'the skirmish screen would offer it');
    assert.equal(missionMapById('anholt-furrow'), ANHOLT_FURROW);
    assert.deepEqual(ANHOLT_FURROW.resources, [], '§11: the day earns nothing');
    assert.deepEqual(ANHOLT_FURROW.hazards, [], '§11: the weather is the walls');
    assert.equal(ANHOLT_FURROW.floorM, 1100, '§11: the base floor is the duct’s top');
  });

  it('restates the mission’s regions on the ground the map paints', () => {
    // The mission regions are a second table and can drift from the map's; a
    // grant or a repaint on a rectangle that is not the ground it names would
    // rate or repaint water the document never described. Asked of the painted
    // cells: the cells a mission region holds are exactly the cells its map
    // region was the last to paint.
    const paintedBy = (name: string) => {
      const cells: string[] = [];
      for (let y = ANHOLT_FURROW.cellM / 2; y < ANHOLT_FURROW.heightM; y += ANHOLT_FURROW.cellM) {
        for (let x = ANHOLT_FURROW.cellM / 2; x < ANHOLT_FURROW.widthM; x += ANHOLT_FURROW.cellM) {
          const last = ANHOLT_FURROW.regions.filter((r) => shapeContains(r, x, y)).pop()!;
          if (last.note!.startsWith(`${name} — `)) cells.push(`${x},${y}`);
        }
      }
      return cells;
    };
    const held = (id: string) => {
      const cells: string[] = [];
      for (let y = ANHOLT_FURROW.cellM / 2; y < ANHOLT_FURROW.heightM; y += ANHOLT_FURROW.cellM) {
        for (let x = ANHOLT_FURROW.cellM / 2; x < ANHOLT_FURROW.widthM; x += ANHOLT_FURROW.cellM) {
          if (shapeContains(region(id), x, y)) cells.push(`${x},${y}`);
        }
      }
      return cells;
    };
    for (const [id, name, count] of [
      ['the-foot', 'The Foot', 8],
      ['standing-furrow', 'The Furrow', 12],
      ['second-furrow', 'Second Furrow', 6],
      ['the-cleft', 'The Cleft', 30],
    ] as const) {
      assert.equal(held(id).length, count, `${id}: the region grew or shrank`);
      assert.deepEqual(
        held(id),
        paintedBy(name),
        `${id}: the mission names ground the map does not paint`
      );
    }
    // `the-furrows` is not a map region: it is both furrows together, so a day
    // that slept in either reads the same. Nor are the two that only a reading
    // asks about, the water over the cleft and the cleft's own head (#2600).
    const both = region('the-furrows');
    assert.deepEqual(
      [both.x, both.y, both.widthM, both.heightM],
      [1250, 1750, 1500, 750],
      '§8, §11: both furrows, one answer'
    );
    assert.equal(both.widthM, region('standing-furrow').widthM + region('second-furrow').widthM);
    for (const r of SEEDING_DEEP_FURROW.regions) {
      for (const metres of [r.x, r.y, r.widthM, r.heightM]) {
        assert.equal(metres % ANHOLT_FURROW.cellM, 0, `${r.id}: off the 250 m cell grid`);
      }
    }
  });

  it('paints kelp on a trench floor and rock where the walls are', () => {
    near(
      terrain.propagationAt(GARDEN.x, GARDEN.y),
      PROPAGATION_FACTOR[Biome.KelpForest],
      0.001,
      '§11: a trench floor painted kelp, because seeded ground absorbs'
    );
    assert.equal(terrain.floorAt(GARDEN.x, GARDEN.y), 2200, '§11: a trench floor painted kelp');
    near(
      terrain.propagationAt(SOWING.x, SOWING.y),
      PROPAGATION_FACTOR[Biome.AbyssalTrench],
      0.001,
      '§11: bare rock at 00:00, and it carries like a trench'
    );
    assert.equal(terrain.floorAt(THROAT.x, THROAT.y), 1800, '§11: the cleft’s floor');
    assert.equal(terrain.floorAt(FOOT.x, FOOT.y), 900, '§11: the Foot’s');
    assert.equal(terrain.floorAt(SILL.x, SILL.y), 2600, '§11: the sill’s');
    // The walls, in the Fourth Trench's spelling: no depth is admitted at all.
    for (const x of [600, 3400]) {
      assert.equal(terrain.admits(x, 1500, 1700), false, '§11: solid — the cleft is the only road');
      assert.equal(terrain.admits(x, 1500, 100), false);
    }
    // §4: the descent is two legs because terrain never lowers a hull, and the
    // second leg is the one that arrives on ground that holds.
    assert.equal(requiredPressureRating(1750), 2, '§4: not 1,800 — the line is the Abyssal line');
    assert.equal(requiredPressureRating(1800), 3, '§4: and the cleft’s floor is exactly it');
    near((1750 - 900) / DEPTH.DESCENT_RATE_MPS, 18.9, 0.05, '§4: 18.9 s of loud at the mouth');
    assert.equal((2200 - 1750) / DEPTH.DESCENT_RATE_MPS, 10, '§4: and ten over the garden');
  });

  it('seats every hull in water its own rating admits, before any grant', () => {
    // `missions.test.ts` reads the hull alone, so the seating has to be legal
    // without the furrow's help — and the whole point of the mission is that
    // it stops being legal the moment the day dives.
    for (const party of SEEDING_DEEP_FURROW.parties) {
      for (const unit of party.units) {
        const rating = unit.pressureRating ?? statsFor(unit.kind).pressureRating;
        assert.ok(
          rating >= requiredPressureRating(unit.depthM),
          `${unit.tag}: crushes on the seat`
        );
        assert.ok(terrain.admits(unit.x, unit.y, unit.depthM), `${unit.tag}: seated in rock`);
      }
    }
    // And the claim that makes the mission: the same tenders, at the furrow's
    // depth, are one band short without the grant.
    for (const hull of tenders) {
      assert.equal(
        requiredPressureRating(2200) - HARVESTER.pressureRating,
        1,
        `${hull.tag}: one band short at 2,200 m, and the ground is the only thing that covers it`
      );
    }
    assert.ok(terrain.admits(2000, 2950, 2400), '§6: the observer’s 13:00 station');
    assert.ok(terrain.admits(1900, 900, 1700), '§9: where the Hollows are driven');
    assert.ok(terrain.admits(2100, 900, 1700));
  });
});

describe('the day, run out — docs/mission-deep-furrow.md §4, §8, §9', () => {
  /**
   * §5's three tasks, played: the dive, the sowing, and the night.
   *
   * The route is the document's own — down at the mouth, quiet down the
   * middle, down again over the garden — and the schedule is §4's clock: in
   * the garden by about two minutes, at the rock by about three, and standing
   * in the furrows from there to the tide.
   */
  function tenderEids(match: Match): number[] {
    return hulls(match.world).filter(
      (eid) => Owner.slot[eid] === PLAYER && Unit.kind[eid] === UnitKind.Harvester
    );
  }

  it('sows the second furrow, turns its water, rates its rock, and reads Complete', () => {
    const match = furrowMatch();
    const lines: { tick: number; speaker: string; text: string }[] = [];
    let sownAtTick = -1;
    let crushedAtSowing = 0;
    for (let tick = 0; tick <= T(18, 30); tick++) {
      const now = match.world.tick;
      const eids = tenderEids(match);
      if (now === T(0, 1)) for (const eid of eids) match.orderMove(PLAYER, eid, MOUTH.x, MOUTH.y);
      if (now === T(0, 12)) for (const eid of eids) match.orderDepth(PLAYER, eid, 1750);
      if (now === T(0, 40)) {
        for (const eid of eids) match.orderMove(PLAYER, eid, GARDEN_MID.x, GARDEN_MID.y);
      }
      // The second leg of the descent, taken inside the garden — which is the
      // only reason three PR-2 hulls survive it. The grant covers the whole
      // dive to 2,200 m, and the sower walks east from there.
      if (now === T(1, 30)) for (const eid of eids) match.orderDepth(PLAYER, eid, 2200);
      if (now === T(1, 50)) {
        // §4's walk: out from under the grant to the hold's near edge and no
        // further, because every metre east of x 2,250 is charged at four a
        // second. `tenderEids` is in spawn order, which is the order the
        // literal declares them in, so the first is the sower — and if it were
        // not, the sounding below would never complete.
        match.orderMove(PLAYER, eids[0]!, SOWING.x - 225, SOWING.y);
        match.orderMove(PLAYER, eids[1]!, 1700, 2125);
        match.orderMove(PLAYER, eids[2]!, 1900, 2050);
      }
      match.update(STEP_MS);
      const view = match.takeMissionView();
      for (const line of match.takeMissionLines()) {
        lines.push({ tick: line.tick, speaker: line.speaker, text: line.text });
      }
      const sown = view?.objectives.find((o) => o.id === 'sown');
      if (sownAtTick < 0 && sown?.status === ObjectiveStatus.Met) {
        sownAtTick = match.world.tick;
        crushedAtSowing = Pressure.unhealable[tenderEids(match)[0]!] ?? 0;
      }
      if (match.missionOver !== null) break;
    }

    const over = match.missionOver;
    assert.ok(over !== null, 'the tide never turned');
    assert.equal(match.world.tick, T(18), '§9: the tide turns at 18:00, however early the sowing');
    assert.ok(sownAtTick > 0, '§4: the sowing never completed');
    assert.ok(
      sownAtTick < T(5),
      `§9: the rock is reachable inside five minutes; took ${sownAtTick}`
    );

    // §4.3 — the ground beat, both halves, on the tick the hold completed.
    near(
      match.world.terrain.propagationAt(SOWING.x, SOWING.y),
      PROPAGATION_FACTOR[Biome.KelpForest],
      0.001,
      '§4: the water over the sown ground goes from carrying to absorbing'
    );
    const sower = tenderEids(match)[0]!;
    assert.equal(Pressure.bonus[sower], 1, '§4: and the rock now holds the hull standing on it');
    // The ledger stops when the grant lands and never heals. "On one tick" is
    // §4's phrase for the ground beat and it is true of the beat; the crush it
    // stops is charged at 60 Hz against a mission that passes at 5, so the
    // last thing the sower pays for is the fifth of a second between the hold
    // completing and the water being sown — 0.8 of a hull point, named here
    // rather than rounded away.
    const tail = (Pressure.unhealable[sower] ?? 0) - crushedAtSowing;
    const onePass =
      (crushAttritionPerSecond(HARVESTER.pressureRating, 2200) * (SIM.TICK_HZ / SIM.ECHO_HZ)) /
      SIM.TICK_HZ;
    assert.ok(
      tail >= 0 && tail <= onePass + 1e-3,
      `§4: the ledger stops with the sowing — it ran on for ${tail.toFixed(2)} against ${onePass}`
    );
    assert.ok(
      crushedAtSowing >= 4 * 55 && crushedAtSowing < HARVESTER.maxHp,
      `§4: the sowing is paid for in hull — the sower spent ${crushedAtSowing} of 300`
    );

    // §8 — both terminal rows met, and the count read at the tide.
    assert.equal(over!.outcome, MissionOutcome.Complete, '§8: two furrows, and people below');
    const status = new Map(over!.objectives.map((o) => [o.id, o.status]));
    assert.equal(status.get('sown'), ObjectiveStatus.Met);
    assert.equal(status.get('tended'), ObjectiveStatus.Met, '§8: scored from 15:30 to the tide');
    assert.equal(status.get('the-day'), ObjectiveStatus.Met, '§8: three read, and sixteen aboard');
    assert.match(over!.epilogue, /^It's two furrows, and there are people asleep down there/);
    assert.match(over!.epilogue, /Two furrows\. The second one sounds like the first one now/);
    assert.match(over!.epilogue, /Three\. Sixteen aboard, by household\./);

    // §9 and §12 — the clock's five voices plus the five the day fired, and
    // Ottilie speaking before the sowing rather than after it.
    const spoken = lines.map((line) => line.speaker);
    assert.equal(spoken.filter((s) => s === 'The watch').length, 3, '§12: the watch, three times');
    assert.equal(spoken.filter((s) => s.startsWith('Bloomwright')).length, 2, '§5: Anholt, twice');
    assert.equal(
      spoken.filter((s) => s.startsWith('The observer')).length,
      2,
      '§6: twice, passive'
    );
    // The seed steps onto the rock before the sowing completes, and says so:
    // fired by the seed rather than by the clock, and by the load rather than
    // by a role the mission cannot spare (§9, §13).
    const ottilie = lines.find((line) => line.speaker.startsWith('Ottilie'));
    assert.ok(ottilie !== undefined, '§9: the seed stepped onto the rock and nobody said so');
    assert.ok(ottilie!.tick < sownAtTick, '§9: fired by the seed, not by the sowing');
    // And the three beats hung on the sowing itself: the repaint and two
    // lines, on one pass, in authored order. Matched by their own sentences
    // rather than by position, because Anholt also speaks in the garden.
    const turnedAnholt = lines.find((line) => line.text.startsWith('There. The water'));
    const turnedObserver = lines.find((line) => line.text.startsWith('It is entered.'));
    assert.ok(turnedAnholt !== undefined && turnedObserver !== undefined, '§12: the furrow turned');
    assert.equal(turnedAnholt!.tick, turnedObserver!.tick, '§9: one event, heard three ways');
    assert.equal(turnedAnholt!.tick, sownAtTick, '§9: on the pass the hold completed');
  });

  it('reads the rock still bare when nobody goes down, and never as a failure', () => {
    // §8's Lost: no sowing and nobody below. The day is read where it stands
    // and the mission closes as a conclusion — Deep Furrow cannot be failed on
    // a clock, and the reading says the ledger rather than the loss.
    const match = furrowMatch();
    for (let tick = 0; tick <= T(18, 30); tick++) {
      match.update(STEP_MS);
      match.takeMissionView();
      if (match.missionOver !== null) break;
    }
    const over = match.missionOver!;
    assert.equal(match.world.tick, T(18));
    assert.equal(over.outcome, MissionOutcome.Lost, '§8: neither row');
    assert.match(over.epilogue, /^The rock's still bare and there aren't two of us in the garden/);
    // And the neutrality guard: three hulls came home, and the count of people
    // prints beneath the Lost without touching it (§8).
    assert.match(over.epilogue, /Three\. Sixteen aboard, by household\./);
    const status = new Map(over.objectives.map((o) => [o.id, o.status]));
    assert.equal(status.get('the-day'), ObjectiveStatus.Met);
    assert.equal(status.get('tended'), ObjectiveStatus.Pending, '§8: nobody slept below');
  });
});

describe('the Orders, obeyed as they read — docs/mission-deep-furrow.md §8, §12 (#2600)', () => {
  /** A day played by what the panel says: the orders a click gives, and waits for hulls to stop. */
  function day() {
    const match = furrowMatch();
    const ended: unknown[] = [];
    const lines: { text: string; tick: number }[] = [];
    let own: EchoSnapshot | undefined;
    const step = (seconds: number): void => {
      for (let i = 0; i < seconds * SIM.TICK_HZ && match.missionOver === null; i++) {
        const next = match.update(STEP_MS)?.get(PLAYER);
        if (next !== undefined) {
          own = next;
          ended.push(...next.selfEvents.flatMap(({ tone }) => tone ?? []));
        }
        lines.push(...match.takeMissionLines());
      }
    };
    const tenders = () => own!.units.filter((unit) => unit.kind === UnitKind.Harvester);
    const ids = () => tenders().map((unit) => unit.id);
    const called = (name: string) => tenders().find((unit) => unit.callsign === name)!;
    return {
      match,
      ended,
      lines,
      step,
      tenders,
      hulls: () => own!.units,
      ids,
      called,
      over: () => match.missionOver,
      row: (id = 'sown') => match.missionView!.objectives.find((o) => o.id === id)!,
      mark: (id: string) => match.missionView!.markers.find((marker) => marker.id === id),
      /** A right click on the ground there: as deep as the ground lies. */
      send: (who: number[], x: number, y: number): void => {
        match.orderMoves(PLAYER, who, x, y, false, match.world.terrain.floorAt(x, y));
      },
      silent: (who: number[], on: boolean): void => {
        for (const id of who) match.setSilentRunning(PLAYER, id, on);
      },
      /** Until nobody has moved for three seconds, which is what *let them finish diving* asks. */
      settle: (): void => {
        step(1);
        for (let still = 0, was = ''; still < 3;) {
          step(1);
          const now = tenders()
            .map(({ x, y, depth }) => [x, y, depth].map(Math.round).join())
            .join(' ');
          still = now === was ? still + 1 : 0;
          was = now;
        }
      },
      lose: (who: number[]): void => {
        for (const id of who) Health.hp[id] = 0;
        step(1);
      },
    };
  }
  const MOUTH_RING = SEEDING_DEEP_FURROW.markers.find((marker) => marker.id === 'the-mouth')!;
  const GARDEN_RING = SEEDING_DEEP_FURROW.markers.find((marker) => marker.id === 'the-garden')!;

  type Day = ReturnType<typeof day>;
  /** The taught way down, taken at once: all three in the garden by about 01:30, silent. */
  const below = (at: { x: number; y: number } = GARDEN_RING): Day => {
    const d = day();
    d.step(1);
    d.send(d.ids(), MOUTH_RING.x, MOUTH_RING.y);
    d.settle();
    d.silent(d.ids(), true);
    d.send(d.ids(), at.x, at.y);
    d.settle();
    return d;
  };
  const sow = (d: Day): void => {
    const sower = d.called('Sower').id;
    d.silent([sower], false);
    d.send([sower], SOWING.x, SOWING.y);
  };
  const until = (d: Day, tick: number): void =>
    d.step(Math.max(0, tick - d.match.world.tick) / SIM.TICK_HZ);
  const WORN = /^The Sower has too little hull left to sow for 60 s/;

  it('sends the Sower on from where it is, rings the next place and counts the minute', () => {
    const d = day();
    d.step(1);
    assert.deepEqual(
      d.tenders().map((unit) => unit.callsign),
      ['Sower', 'Tender Two', 'Tender Three'],
      '§3: three cards, and three names'
    );
    const said = () => [d.row().text, d.row().viaMarkerId, d.mark('the-second-furrow')?.taker];
    const sower = d.called('Sower').id;
    const ready = { unitId: sower, depthM: 2200, doing: 'sowing' };
    assert.deepEqual(said(), [
      "There's no quiet way down. We'd rather the diving happened at the mouth, where there's room.",
      'the-mouth',
      undefined,
    ]);
    d.send(d.ids(), MOUTH_RING.x, MOUTH_RING.y);
    d.settle();
    assert.deepEqual(said(), [
      'Slowly from here, down the middle. Nothing on the walls moves for a quiet hull.',
      'the-garden',
      undefined,
    ]);
    d.silent(d.ids(), true);
    d.send(d.ids(), GARDEN_RING.x, GARDEN_RING.y);
    d.settle();
    assert.deepEqual(said(), [
      "It holds. That's the only ground down here that does.",
      undefined,
      ready,
    ]);
    assert.equal(d.row().endsAtTick, undefined, 'nothing is running yet');
    d.silent([sower], false);
    d.send([sower], SOWING.x, SOWING.y);
    while (d.called('Sower').sounding === undefined) d.step(1);
    assert.deepEqual(said(), [
      "That's the rock under the sower. Four a second, from here.",
      undefined,
      ready,
    ]);
    const { heldS, ofS, doing } = d.called('Sower').sounding!;
    assert.deepEqual([ofS, doing], [60, 'sowing']);
    const endsAt = d.row().endsAtTick!;
    near(
      endsAt - d.match.world.tick,
      (ofS - heldS) * SIM.TICK_HZ,
      12,
      '§4: the minute, on the row'
    );
    d.step(20);
    assert.equal(d.row().endsAtTick, endsAt, 'one end, counted down to');
    d.step(41);
    const { status, text, endsAtTick } = d.row();
    assert.equal(status, ObjectiveStatus.Met);
    assert.match(text, /^The second furrow wants sowing\./, '§8: no next place beside MET');
    assert.equal(endsAtTick, undefined);
    assert.deepEqual(d.ended, [{ heldS: 60, ofS: 60, doing: 'sowing' }], 'and the log is told it');
    assert.equal(d.mark('the-second-furrow')?.taker, undefined);
    assert.ok(d.called('Sower').hp > 0);
  });

  it('brings all three through whole, from anywhere in the rings it names', () => {
    for (const [dx, dy] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ] as const) {
      const d = day();
      d.step(1);
      const rim = (ring: { x: number; y: number; radiusM: number }) =>
        [ring.x + dx * 0.97 * ring.radiusM, ring.y + dy * 0.97 * ring.radiusM] as const;
      d.send(d.ids(), ...rim(MOUTH_RING));
      d.settle();
      d.silent(d.ids(), true);
      d.send(d.ids(), ...rim(GARDEN_RING));
      d.settle();
      assert.deepEqual(
        d.tenders().map((unit) => unit.hp),
        [300, 300, 300],
        `by the ${dx},${dy} rim of both rings`
      );
      assert.equal(d.row().text, "It holds. That's the only ground down here that does.");
    }
  });

  it('speaks of the garden once somebody is in it, and counts three when there are three', () => {
    const d = day();
    d.step(310);
    const garden = () => d.lines.filter(({ text }) => /you're sitting on it|^Three, at/.test(text));
    assert.deepEqual(garden(), [], '§9: nobody has come, past both old ticks');
    d.send(d.ids(), MOUTH_RING.x, MOUTH_RING.y);
    d.settle();
    d.silent(d.ids(), true);
    d.send(d.ids(), GARDEN_RING.x, GARDEN_RING.y);
    d.settle();
    assert.deepEqual(
      garden().map(({ text }) => text.slice(0, 5)),
      ['Ten y', 'Three']
    );
    // And not before its tick, over a day that is down in two minutes (`notBeforeTick`).
    const early = below();
    until(early, T(4, 59));
    const counted = () => early.lines.filter(({ text }) => /^Three, at/.test(text)).length;
    assert.equal(counted(), 0, '§9: three are there, and it is not 05:00');
    until(early, T(5, 1));
    assert.equal(counted(), 1);
  });

  it('fails the row with the Sower, and goes on while two can sleep below', () => {
    const d = day();
    d.step(2);
    d.lose([d.called('Sower').id]);
    const { status, text, markerId } = d.row();
    assert.equal(status, ObjectiveStatus.Failed, '§8: nobody else was carrying any');
    assert.match(text, /^The seed went with the Sower\./);
    assert.equal(markerId, undefined, 'and no ring is left to go to');
    d.send(d.ids(), MOUTH_RING.x, MOUTH_RING.y);
    d.settle();
    d.silent(d.ids(), true);
    d.send(d.ids(), GARDEN_RING.x, GARDEN_RING.y);
    d.step((T(15, 29) - d.match.world.tick) / SIM.TICK_HZ);
    const called = () => d.match.missionView!.objectives[0]!.id === 'last-call';
    assert.equal(called(), false, '§8: two can still be read as having stayed');
    d.step(2);
    assert.equal(d.row('tended').status, ObjectiveStatus.Met);
    assert.ok(called(), 'and have, so nothing is left to change it');
    d.step(70);
    assert.equal(d.over()?.outcome, MissionOutcome.Partial);
  });

  it('is read a minute after nothing can change it, and not at 18:00', () => {
    const d = day();
    d.step(2);
    d.lose([d.called('Sower').id, d.called('Tender Two').id]);
    const from = d.match.world.tick;
    const [call] = d.match.missionView!.objectives;
    assert.equal(call!.id, 'last-call');
    assert.match(call!.text, /^Nothing we do now changes tonight\./);
    near(call!.endsAtTick!, from + T(1), SIM.TICK_HZ + 12, '§8: a minute, on a clock');
    assert.match(d.lines.at(-1)!.text, /^Nothing any of us does now will change tonight\./);
    d.step(70);
    assert.equal(d.over()?.outcome, MissionOutcome.Lost);
    near(d.match.world.tick, call!.endsAtTick!, 12, 'read as the clock ends');
    // With the words that are the close's own, and none of the day's that had not come yet.
    const atClose = d.lines.filter(({ tick }) => tick > call!.endsAtTick! - T(0, 5));
    assert.deepEqual(
      atClose.map(({ text }) => text.slice(0, 13)),
      ['I opposed it.']
    );
    assert.match(
      d.over()!.epilogue,
      /Fewer than three\. The walls have a schedule and the rock has a price/
    );
  });

  it('reads a sown day early too, once too few are left to sleep in it', () => {
    const d = day();
    d.step(1);
    d.send(d.ids(), MOUTH_RING.x, MOUTH_RING.y);
    d.settle();
    d.silent(d.ids(), true);
    d.send(d.ids(), GARDEN_RING.x, GARDEN_RING.y);
    d.settle();
    const sower = d.called('Sower').id;
    d.silent([sower], false);
    d.send([sower], SOWING.x, SOWING.y);
    while (d.row().status === ObjectiveStatus.Pending) d.step(1);
    d.step(90);
    assert.equal(d.over(), null, '§8: with three below it runs its length');
    d.lose(d.ids().slice(1));
    assert.equal(d.match.missionView!.objectives[0]!.id, 'last-call');
    assert.equal(d.row().status, ObjectiveStatus.Met, 'sown is sown');
    d.step(70);
    assert.equal(d.over()?.outcome, MissionOutcome.Partial);
  });

  it('sends no Sower back to the rock that cannot last the sowing', () => {
    // Taken off after 3 s and told *leave it there for 60 s*, it went back and was lost 0.2 s short.
    const d = below();
    sow(d);
    while (d.called('Sower').sounding === undefined) d.step(1);
    d.step(3);
    d.send([d.called('Sower').id], GARDEN_RING.x, GARDEN_RING.y);
    d.settle();
    const { hp } = d.called('Sower');
    assert.ok(hp > 239 && hp < 258, `the premise: ${hp} hull, and it needs more from there`);
    assert.match(d.row().gloss!, WORN);
    assert.equal(d.row().status, ObjectiveStatus.Pending, 'not lost yet: nobody has gone back');

    // And past the least the hold itself takes, the row is lost with the hull afloat.
    const e = below();
    sow(e);
    while (e.called('Sower').sounding === undefined) e.step(1);
    e.step(20);
    e.send([e.called('Sower').id], GARDEN_RING.x, GARDEN_RING.y);
    e.step(2);
    assert.equal(e.row().status, ObjectiveStatus.Failed);
    assert.match(e.row().gloss!, WORN);
    // By the hull and not by how it was worn: a hull under the hold's own 239 fails it, and no more.
    for (const [hull, status] of [
      [240, ObjectiveStatus.Pending],
      [238, ObjectiveStatus.Failed],
    ] as const) {
      const f = below();
      Health.hp[f.called('Sower').id] = hull;
      f.step(1);
      assert.equal(f.row().status, status, `${hull} hull`);
      assert.match(f.row().gloss!, WORN);
    }
    e.lose(e.ids().slice(1));
    assert.equal(e.match.missionView!.objectives[0]!.id, 'last-call', '§8: and the day is read');
    // *2 Harvesters in the furrows still count* was read over one.
    assert.match(
      e.row().gloss!,
      /the night counts if 2 Harvesters are in the furrows from T\+15:30/
    );
    e.lose([e.called('Sower').id]);
    assert.match(
      e.row().text,
      /^The seed went with the Sower\./,
      'the other words, once it is gone'
    );
  });

  it('asks for no more hull than the sowing takes, and no less', () => {
    // §4's two figures, measured: 239 is the hold, and 258 is the hold and the longest way to it.
    const ends = (hull: number, from: { x: number; y: number }): ObjectiveStatus => {
      const d = below(from);
      Health.hp[d.called('Sower').id] = hull;
      sow(d);
      d.step(90);
      return d.row().status;
    };
    assert.equal(ends(258, { x: 1950, y: 1900 }), ObjectiveStatus.Met, 'from the far side');
    assert.equal(ends(255, GARDEN_RING), ObjectiveStatus.Met, 'the hold begins at 241');
    assert.equal(ends(251, GARDEN_RING), ObjectiveStatus.Failed, 'and at 237 is not finished');
  });

  it('sows on the rock and not over it, and a click in the ring takes the Sower down', () => {
    // Sent silent from the mouth it follows the floor to the line it is rated for. Switched to
    // working there it sowed the furrow with all its hull (§4.3).
    const d = day();
    d.step(1);
    d.send(d.ids(), MOUTH_RING.x, MOUTH_RING.y);
    d.settle();
    d.silent(d.ids(), true);
    const sower = d.called('Sower').id;
    d.send([sower], SOWING.x, SOWING.y);
    d.settle();
    d.silent([sower], false);
    d.step(65);
    assert.equal(d.row().status, ObjectiveStatus.Pending);
    assert.equal(d.called('Sower').hp, 300, 'and it pays for nothing it did not get');
    assert.ok(d.called('Sower').depth < 1800, `${d.called('Sower').depth} m`);
    assert.match(d.row().gloss!, /^It is not sowing: end Silent Running and send the Sower into/);
    d.silent([sower], true);
    d.send([sower], SOWING.x + 80, SOWING.y - 60);
    d.step(12);
    assert.equal(d.called('Sower').sounding?.doing, 'sowing', 'one click does both');
    d.step(60);
    assert.equal(d.row().status, ObjectiveStatus.Met);
    assert.ok(d.called('Sower').hp < 60, '§4: every second of it paid for');
  });

  it('goes by the sowing on the rock, and not by the place', () => {
    // *Leave it there* was read over a silent Sower, with no clock, until it was lost.
    const d = below();
    const sower = d.called('Sower').id;
    d.send([sower], SOWING.x, SOWING.y);
    d.step(20);
    assert.equal(d.called('Sower').sounding, undefined, 'the premise: silent, in the ring');
    assert.equal(d.row().text, "It's over the second furrow, and nothing's going in.");
    d.silent([sower], false);
    d.step(1);
    assert.match(d.row().gloss!, /^Leave the Sower on the second furrow until it has sown/);
    assert.ok(d.row().endsAtTick !== undefined);
  });

  it('reads a day that nothing can change in words that are so, with nobody lost', () => {
    // A worn Sower starts the minute too. It said *there aren't enough of ours left*, over three
    // Harvesters asleep in the garden.
    const d = below();
    Health.hp[d.called('Sower').id] = 200;
    until(d, T(15, 31));
    assert.equal(d.tenders().length, 3);
    assert.equal(d.row('tended').status, ObjectiveStatus.Met);
    const [call] = d.match.missionView!.objectives;
    assert.equal(call!.id, 'last-call');
    for (const said of [call!.text, call!.gloss!, d.lines.at(-1)!.text]) {
      assert.doesNotMatch(said, /enough of ours|Too few|left/);
    }
    d.step(70);
    assert.equal(d.over()?.outcome, MissionOutcome.Partial);
  });

  it('lays the garden’s ring and the furrows’ on rated ground, for a crowd of five', () => {
    const rated = SEEDING_DEEP_FURROW.regions.find(({ id }) => id === 'standing-furrow')!;
    // A crowd lies up to 150 m from the click, and the rock east of the ring costs four a second.
    for (const id of ['the-garden', 'the-furrows']) {
      const { x, radiusM } = SEEDING_DEEP_FURROW.markers.find((marker) => marker.id === id)!;
      assert.ok(x + radiusM + 100 <= rated.x + rated.widthM, `${id} spills onto the rock`);
      assert.ok(x - radiusM >= rated.x, id);
    }
    for (const [dx, dy] of [
      [0.97, 0],
      [0, 0.97],
      [0, -0.97],
    ] as const) {
      const d = day();
      d.step(1);
      const ids = d.hulls().map(({ id }) => id);
      d.send(ids, MOUTH_RING.x, MOUTH_RING.y);
      d.settle();
      d.silent(ids, true);
      d.send(
        ids,
        GARDEN_RING.x + dx * GARDEN_RING.radiusM,
        GARDEN_RING.y + dy * GARDEN_RING.radiusM
      );
      d.settle();
      d.step(20);
      assert.deepEqual(
        d.hulls().map(({ hp, maxHp }) => hp === maxHp),
        [true, true, true, true, true],
        `by ${dx},${dy}`
      );
    }
  });

  it('says when it is too late to sow, and sends nobody down the middle', () => {
    const d = day();
    until(d, T(14, 19));
    assert.equal(d.row().viaMarkerId, 'the-mouth');
    until(d, T(14, 21));
    assert.match(
      d.row().gloss!,
      /^It is too late to sow the second furrow: send any Harvester already past the mouth on/
    );
    assert.equal(d.row().viaMarkerId, 'the-garden');
    // And the last second it asks is one that loses nobody. One asked at 14:39 was still diving in
    // the doorway at 15:00, was told only to keep out of the middle, and lay in it.
    const asked = day();
    until(asked, T(14, 19));
    asked.send(asked.ids(), MOUTH_RING.x, MOUTH_RING.y);
    asked.settle();
    asked.silent(asked.ids(), true);
    asked.send(asked.ids(), GARDEN_RING.x, GARDEN_RING.y);
    until(asked, T(18, 1));
    assert.equal(asked.ids().length, 3);
    // In the cleft, where the way down ends between the Hollows from 15:00.
    const c = day();
    c.step(1);
    c.send(c.ids(), MOUTH_RING.x, MOUTH_RING.y);
    until(c, T(14, 59));
    assert.match(c.row().gloss!, /^Once they have stopped diving/);
    until(c, T(15, 1));
    assert.match(
      c.row().gloss!,
      /^It is too late to sow the second furrow: .* silent where they are\.$/
    );
    // A day at the mouth already, on the side of its ring the walls come down to, and awake (#2622).
    const atTheMouth = (hush: boolean) => {
      const late = day();
      until(late, T(14, 9));
      late.send(late.ids(), MOUTH_RING.x, MOUTH_RING.y + 0.8 * MOUTH_RING.radiusM);
      until(late, T(15, 2));
      if (hush) late.silent(late.ids(), true);
      until(late, T(18, 1));
      return late.ids().length;
    };
    assert.equal(atTheMouth(true), 3, 'silent where they are, as the line says');
    assert.ok(atTheMouth(false) < 3, 'the control: awake in the doorway');
    // In the garden, and one sent on its last second, from the far rim, beats the tide.
    const e = below();
    until(e, T(16, 31));
    assert.match(e.row().gloss!, /^It is too late to sow the second furrow/);
    const last = below({ x: GARDEN_RING.x - 0.95 * GARDEN_RING.radiusM, y: GARDEN_RING.y });
    until(last, T(16, 29));
    assert.match(last.row().gloss!, /^Send the Sower alone/);
    sow(last);
    until(last, T(18, 1));
    assert.equal(last.over()?.outcome, MissionOutcome.Complete);
    until(e, T(18, 1));
    // The result is no place for a next step: it read *OPEN It holds*.
    const card = e.over()!.objectives.find(({ id }) => id === 'sown')!;
    assert.match(card.text, /^The second furrow wants sowing\./);
  });

  it('stops nobody in the middle that it has sent there (#2631)', () => {
    // At the mouth, silent, and sent down the middle at 14:52, as the row had it until 14:59. Then it
    // read *go silent where you are and keep out of the middle*, to a day that was in the middle.
    const ring = (id: string) => SEEDING_DEEP_FURROW.markers.find((marker) => marker.id === id)!;
    const sent = () => {
      const d = day();
      until(d, T(13, 40));
      d.send(d.ids(), MOUTH_RING.x, MOUTH_RING.y);
      until(d, T(14, 52));
      assert.match(d.row().gloss!, /send them down the middle to the garden/, 'the premise');
      d.silent(d.ids(), true);
      d.send(d.ids(), GARDEN_RING.x, GARDEN_RING.y);
      until(d, T(15, 4));
      return d;
    };
    const goesOn = sent();
    assert.match(goesOn.row().gloss!, /send any Harvester already past the mouth on to the garden/);
    assert.equal(goesOn.row().viaMarkerId, 'the-garden');
    until(goesOn, T(18, 1));
    assert.equal(goesOn.ids().length, 3);
    // The control: it lies down where it is, and goes to the wall when the night's line says so.
    const stops = sent();
    for (const id of stops.ids()) stops.match.orderStop(0, id);
    until(stops, T(15, 32));
    stops.send(stops.ids(), ring('the-west-wall').x, ring('the-west-wall').y);
    until(stops, T(18, 1));
    assert.ok(stops.ids().length < 3, 'the premise: lying down there costs somebody');
  });

  it('asks nobody for the night who cannot be there by the tide (#2600)', () => {
    const d = day();
    until(d, T(16, 29));
    const night = () => d.match.missionView!.objectives.find(({ id }) => id === 'tended')!;
    assert.match(night().gloss!, /by the west wall, not the middle/);
    until(d, T(16, 31));
    assert.match(
      night().gloss!,
      /^It is too late to set out for the furrows: let any Harvester already/
    );
    assert.equal(night().viaMarkerId, undefined, 'and rings no way there');
    assert.equal(night().status, ObjectiveStatus.Pending, 'for two of them may be down there');
  });

  it('lets a pair go on that set out while it was asked to, and calls nobody off the wall (#2622)', () => {
    // The third is home with the seed, and it is what the row goes by. Told that it was too late to
    // reach the furrows, 56 of 57 such pairs were in them by the tide.
    const d = day();
    until(d, T(16, 20));
    const pair = d.hulls().filter(({ callsign }) => callsign?.startsWith('Tender'));
    const ids = pair.map(({ id }) => id);
    const at = (id: string) => SEEDING_DEEP_FURROW.markers.find((marker) => marker.id === id)!;
    d.send(ids, at('the-west-wall').x, at('the-west-wall').y);
    const deep = () => d.hulls().filter(({ id, depth }) => ids.includes(id) && depth > 1765);
    while (deep().length < ids.length && d.match.world.tick < T(17)) d.step(1);
    d.step(3);
    d.silent(ids, true);
    d.send(ids, at('the-garden').x, at('the-garden').y);
    const night = () => d.match.missionView!.objectives.find(({ id }) => id === 'tended')!;
    const said = new Set<string>();
    while (d.match.world.tick < T(17, 59)) {
      d.step(1);
      if (night().status === ObjectiveStatus.Pending) said.add(night().gloss!);
    }
    assert.ok(
      [...said].some((line) => /let any Harvester already on its way go on, silent/.test(line)),
      `the premise: it is told so on the way. ${[...said].join(' / ')}`
    );
    assert.ok(![...said].some((line) => /too late to reach/.test(line)));
    until(d, T(18, 1));
    const card = d.over()!.objectives.find(({ id }) => id === 'tended')!;
    assert.equal(card.status, ObjectiveStatus.Met);
  });

  it('brings a day back by the west wall that had gone home, from anywhere in the rings', () => {
    // Sown and home by 05:00, for nothing is asked until 15:30. Then one click in the furrows'
    // ring, or the mouth and the garden, was between two Hollows and lost all three.
    const ring = (id: string) => SEEDING_DEEP_FURROW.markers.find((marker) => marker.id === id)!;
    for (const [dx, dy] of [
      [0, 0],
      [0.95, 0],
      [0, 0.95],
      [-0.95, 0],
      [0, -0.95],
    ] as const) {
      const d = day();
      until(d, T(15, 31));
      const go = (id: string): void => {
        const { x, y, radiusM } = ring(id);
        d.send(d.ids(), x + dx * radiusM, y + dy * radiusM);
        d.settle();
      };
      const said = () => [d.row('tended').viaMarkerId, d.row('tended').gloss!.slice(0, 46)];
      assert.deepEqual(said(), ['the-west-wall', 'Bring 2 Harvesters into the furrows by the wes']);
      go('the-west-wall');
      assert.deepEqual(said(), ['the-garden', 'Once they have stopped diving, go silent and s']);
      d.silent(d.ids(), true);
      go('the-garden');
      assert.equal(d.row('tended').status, ObjectiveStatus.Met, `by ${dx},${dy}`);
      assert.deepEqual(
        d.tenders().map((unit) => unit.hp),
        [300, 300, 300]
      );
    }
  });

  it('sends the two it asks for the whole way, with the third left at home', () => {
    // A sown day's Sower has 46 hull, so two go. The row read by the one at home, and had no second
    // step for the pair: they went on as they lay, and were lost.
    const ring = (id: string) => SEEDING_DEEP_FURROW.markers.find((marker) => marker.id === id)!;
    const d = day();
    until(d, T(15, 31));
    assert.match(d.row('tended').gloss!, /then go silent down the wall to the garden\.$/);
    const two = ['Tender Two', 'Tender Three'].map((name) => d.called(name).id);
    d.send(two, ring('the-west-wall').x, ring('the-west-wall').y);
    d.settle();
    assert.equal(d.row('tended').viaMarkerId, 'the-garden');
    assert.match(d.row('tended').gloss!, /^Once they have stopped diving, go silent/);
    d.silent(two, true);
    d.send(two, ring('the-garden').x, ring('the-garden').y);
    until(d, T(18, 1));
    assert.equal(d.over()?.outcome, MissionOutcome.Partial);
    assert.equal(
      d.over()!.objectives.find(({ id }) => id === 'tended')!.status,
      ObjectiveStatus.Met
    );
    assert.deepEqual(
      d.tenders().map(({ hp }) => hp),
      [300, 300, 300]
    );
  });

  it('sends a tender waiting at the mouth to the wall first, and never back from it', () => {
    const d = day();
    d.step(1);
    d.send(d.ids(), MOUTH_RING.x, MOUTH_RING.y);
    d.settle();
    d.silent(d.ids(), true);
    until(d, T(15, 31));
    assert.match(d.row('tended').gloss!, /send them there first, silent/);
    const wall = SEEDING_DEEP_FURROW.markers.find((marker) => marker.id === 'the-west-wall')!;
    d.send(d.ids(), wall.x, wall.y);
    d.settle();
    d.send(d.ids(), GARDEN_RING.x, GARDEN_RING.y);
    while (d.row('tended').status === ObjectiveStatus.Pending && d.over() === null) {
      assert.equal(d.row('tended').viaMarkerId, 'the-garden');
      d.step(1);
    }
    assert.equal(d.row('tended').status, ObjectiveStatus.Met);
    assert.deepEqual(
      d.tenders().map((unit) => unit.hp),
      [300, 300, 300]
    );
  });

  it('gives no minute the tide would cut short', () => {
    // Called at 17:30 it ran a clock to 18:30, and the day was read at 18:00.
    const d = day();
    until(d, T(17, 30));
    d.lose(d.ids().slice(0, 2));
    assert.notEqual(d.match.missionView!.objectives[0]!.id, 'last-call');
    assert.ok(!d.lines.some(({ text }) => /We'll give it a minute/.test(text)));
    d.step(40);
    assert.equal(d.match.world.tick, T(18));
    assert.equal(d.over()?.outcome, MissionOutcome.Lost);
  });
});

describe('the ground both missions stand on — §11, drawn in shapes (#1153)', () => {
  // The regions as 4d80c700 drew them, before #1153 redrew both walls and the
  // sill in shapes: written out rather than read from the literal, so the
  // reference cannot move with the map it checks.
  const RECTANGLES: MapRect[] = [
    rect(0, 0, 4000, 3000, Biome.OpenWater, 1100, 0, 'The Lanes'),
    rect(1500, 0, 1000, 500, Biome.OpenWater, 900, 0, 'The Foot'),
    rect(0, 500, 1250, 2500, Biome.OpenWater, 0, 1, 'The West Wall'),
    rect(2750, 500, 1250, 2500, Biome.OpenWater, 0, 1, 'The East Wall'),
    rect(1250, 500, 1500, 1250, Biome.AbyssalTrench, 1800, 0, 'The Cleft'),
    rect(1250, 1750, 1000, 750, Biome.KelpForest, 2200, 0, 'The Furrow'),
    rect(2250, 1750, 500, 750, Biome.AbyssalTrench, 2200, 0, 'Second Furrow'),
    rect(1250, 2500, 1500, 500, Biome.AbyssalTrench, 2600, 0, 'The Sill'),
  ];
  function rect(
    x: number,
    y: number,
    widthM: number,
    heightM: number,
    biome: Biome,
    floorM: number,
    ceilingM: number,
    name: string
  ): MapRect {
    return { x, y, widthM, heightM, biome, floorM, ceilingM, note: `${name} — ` };
  }
  const map = ANHOLT_FURROW;
  const boxes: MapDefinition = { ...map, regions: RECTANGLES };
  const ground = terrainFor(map);
  const was = terrainFor(boxes);
  const cellM = map.cellM;
  // Asked of the cell, never the point: a point inside a polygon can stand in
  // a cell the polygon does not claim (terrain.ts, `shapeContains`).
  const centre = (m: number) => (Math.floor(m / cellM) + 0.5) * cellM;
  /** The region that painted the cell under a point: the last whose shape holds its centre. */
  const regionAt = (on: MapDefinition, x: number, y: number): string => {
    let name = '';
    for (const r of on.regions) {
      if (shapeContains(r, centre(x), centre(y))) name = r.note!.split(' — ')[0]!;
    }
    return name;
  };
  const groundOf = (on: ReturnType<typeof terrainFor>, x: number, y: number): unknown[] => [
    Biome[on.biomeAt(x, y)],
    on.floorAt(x, y),
    on.ceilingAt(x, y),
  ];
  const changed = (x: number, y: number) =>
    groundOf(ground, x, y).join() !== groundOf(was, x, y).join();
  const missions = MISSIONS.filter((mission) => mission.mapId === map.id);

  type Point = { what: string; x: number; y: number; depthM?: number };
  /** Every point a mission seats, marks, sounds, orders or drives, read off its literal. */
  const pointsOf = (mission: MissionDefinition): Point[] => {
    const points: Point[] = map.spawns.map((spawn) => ({ what: 'the spawn', ...spawn }));
    for (const party of mission.parties) {
      for (const thing of [...party.units, ...(party.structures ?? []), ...(party.emitters ?? [])])
        points.push({ what: thing.tag, x: thing.x, y: thing.y, depthM: thing.depthM });
    }
    for (const marker of mission.markers) points.push({ what: marker.id, ...marker });
    for (const sounding of mission.soundings ?? []) points.push({ what: sounding.id, ...sounding });
    for (const beat of [...mission.beats, ...(mission.conditionalBeats ?? [])]) {
      if (beat.kind === 'move') points.push({ what: `${beat.tag}'s move`, ...beat });
      if (beat.kind === 'creature') {
        if (beat.spawnAt !== undefined) points.push({ what: beat.tag, ...beat.spawnAt });
        points.push({ what: `${beat.tag}, driven`, ...beat.driveTo });
      }
    }
    return points;
  };
  type Leg = { what: string; from: Required<Point>; to: Required<Point> };
  /** Every scripted leg: a hull's seat, then its moves in tick order; each creature's drives. */
  const legsOf = (mission: MissionDefinition): Leg[] => {
    const legs: Leg[] = [];
    const where = new Map<string, Required<Point>>();
    for (const party of mission.parties) {
      for (const unit of party.units) where.set(unit.tag, { what: unit.tag, ...unit });
    }
    for (const beat of [...mission.beats].sort((a, b) => a.atTick - b.atTick)) {
      if (beat.kind !== 'move' && beat.kind !== 'creature') continue;
      const key = beat.kind === 'move' ? beat.tag : `creature ${beat.tag}`;
      const from =
        beat.kind === 'creature' && beat.spawnAt !== undefined
          ? { what: beat.tag, ...beat.spawnAt }
          : where.get(key)!;
      const at = beat.kind === 'move' ? beat : beat.driveTo;
      const to = { what: beat.tag, x: at.x, y: at.y, depthM: at.depthM ?? from.depthM };
      legs.push({ what: `${beat.tag} at tick ${beat.atTick}`, from, to });
      where.set(key, to);
    }
    return legs;
  };

  it('is played by Deep Furrow and In Writing', () => {
    // Every block below reads its points off these two; a third mission on
    // this map would be checked by them without being named here.
    assert.deepEqual(
      missions.map((mission) => mission.id),
      ['seeding-deep-furrow', 'seeding-in-writing']
    );
  });

  it('opens twelve cells that were rock, and changes nothing else', () => {
    // §11: three at each wall's outer north corner, now the lanes' Open Water
    // at 1,100 m, and three at each wall's foot, now the sill's Abyssal Trench
    // at 2,600 m. A rock cell admits nothing, so none of the twelve closes a
    // way a hull had.
    const cells: Record<string, string[]> = {};
    for (let y = cellM / 2; y < map.heightM; y += cellM) {
      for (let x = cellM / 2; x < map.widthM; x += cellM) {
        if (!changed(x, y)) continue;
        assert.deepEqual(groundOf(was, x, y), ['OpenWater', 0, 1], `${x},${y} was rock`);
        const now = `${regionAt(map, x, y)} ${groundOf(ground, x, y).join('/')}`;
        (cells[now] ??= []).push(`${x},${y}`);
      }
    }
    assert.deepEqual(cells, {
      'The Lanes OpenWater/1100/0': [
        '125,625',
        '375,625',
        '3625,625',
        '3875,625',
        '125,875',
        '3875,875',
      ],
      'The Sill AbyssalTrench/2600/0': [
        '1125,2625',
        '2875,2625',
        '875,2875',
        '1125,2875',
        '2875,2875',
        '3125,2875',
      ],
    });
  });

  it('stands every authored point of both missions on the ground it stood on', () => {
    // The counts keep a point from dropping out unasked: the spawn, every
    // seat, structure, marker and sounding, and every move and creature point.
    // §11's ground, by the region that paints it.
    const SECTION_11: Record<string, unknown[]> = {
      'The Lanes': ['OpenWater', 1100, 0],
      'The Foot': ['OpenWater', 900, 0],
      'The Cleft': ['AbyssalTrench', 1800, 0],
      'The Furrow': ['KelpForest', 2200, 0],
      'Second Furrow': ['AbyssalTrench', 2200, 0],
      'The Sill': ['AbyssalTrench', 2600, 0],
    };
    const counts: Record<string, number> = {};
    const regions: Record<string, Record<string, number>> = {};
    for (const mission of missions) {
      const points = pointsOf(mission);
      counts[mission.id] = points.length;
      const tally: Record<string, number> = {};
      for (const { what, x, y } of points) {
        const where = `${mission.id}: ${what} at ${x},${y}`;
        const name = regionAt(map, x, y);
        assert.deepEqual(groundOf(ground, x, y), SECTION_11[name], where);
        assert.deepEqual(groundOf(ground, x, y), groundOf(was, x, y), where);
        assert.equal(name, regionAt(boxes, x, y), where);
        tally[name] = (tally[name] ?? 0) + 1;
      }
      regions[mission.id] = tally;
    }
    assert.deepEqual(counts, { 'seeding-deep-furrow': 28, 'seeding-in-writing': 108 });
    assert.deepEqual(regions, {
      'seeding-deep-furrow': {
        'The Lanes': 2,
        'The Foot': 6,
        'The Cleft': 14,
        'The Furrow': 2,
        'Second Furrow': 2,
        'The Sill': 2,
      },
      'seeding-in-writing': {
        'The Lanes': 2,
        'The Foot': 2,
        'The Cleft': 16,
        'The Furrow': 46,
        'Second Furrow': 33,
        'The Sill': 9,
      },
    });
  });

  it('keeps every cell of every mission region on the ground it stood on', () => {
    let cells = 0;
    for (const mission of missions) {
      for (const region of mission.regions) {
        for (let y = cellM / 2; y < map.heightM; y += cellM) {
          for (let x = cellM / 2; x < map.widthM; x += cellM) {
            if (!shapeContains(region, x, y)) continue;
            cells++;
            const where = `${mission.id}: ${region.id} at ${x},${y}`;
            assert.deepEqual(groundOf(ground, x, y), groundOf(was, x, y), where);
            assert.equal(regionAt(map, x, y), regionAt(boxes, x, y), where);
          }
        }
      }
    }
    // Deep Furrow's Foot, both furrows, the standing furrow, the second, the
    // cleft, the water above it and its head; In Writing's Foot and second
    // furrow: every cell centre.
    assert.equal(cells, 8 + 18 + 12 + 6 + 30 + 32 + 8 + 10 + (8 + 6));
  });

  it('crosses no cell whose PF moved on a line between two authored points', () => {
    // §11: the sill's six new cells carry at 1.6 where the rock's paint was
    // 1.0, and the other six kept the rock's Open Water. Every pair of points
    // either mission authors, walked every ten metres.
    let pairs = 0;
    for (const mission of missions) {
      const points = pointsOf(mission);
      for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length; j++) {
          pairs++;
          const a = points[i]!;
          const b = points[j]!;
          const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 10));
          for (let k = 0; k <= n; k++) {
            const x = a.x + ((b.x - a.x) * k) / n;
            const y = a.y + ((b.y - a.y) * k) / n;
            const where = `${mission.id}: ${a.what} to ${b.what} at ${x},${y}`;
            assert.equal(ground.biomeAt(x, y), was.biomeAt(x, y), where);
          }
        }
      }
    }
    assert.equal(pairs, (28 * 27) / 2 + (108 * 107) / 2);
  });

  it('walks and routes every scripted leg as it did in rectangles', () => {
    // A move or drive whose straight segment the ground refuses is planned by
    // `Pathfinder.findPath`, and a partial route ends at the reachable cell
    // nearest the order, so an opened cell could pull a hull off its track
    // without its line crossing it. So every leg is walked every ten metres
    // for its biome and what admits it, and asked from every 125 m of its
    // line, at every 25 m of the depths it spans and at its end depth.
    const pathfinder = new Pathfinder(ground.cols, ground.rows);
    const route: number[] = [];
    const before: number[] = [];
    const counts: Record<string, number> = {};
    let planned = 0;
    for (const mission of missions) {
      const legs = legsOf(mission);
      counts[mission.id] = legs.length;
      for (const { what, from, to } of legs) {
        const shallowM = Math.min(from.depthM, to.depthM);
        const deepestM = Math.max(from.depthM, to.depthM);
        const depths: number[] = [];
        for (let depthM = shallowM; depthM < deepestM; depthM += 25) depths.push(depthM);
        depths.push(deepestM);
        const walk = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 10));
        for (let i = 0; i <= walk; i++) {
          const x = from.x + ((to.x - from.x) * i) / walk;
          const y = from.y + ((to.y - from.y) * i) / walk;
          const where = `${mission.id}: ${what} at ${Math.round(x)},${Math.round(y)}`;
          assert.equal(ground.biomeAt(x, y), was.biomeAt(x, y), where);
          for (const depthM of depths) {
            assert.equal(
              ground.admits(x, y, depthM),
              was.admits(x, y, depthM),
              `${where} ${depthM}`
            );
          }
        }
        const n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 125));
        for (const depthM of depths) {
          for (let i = 0; i <= n; i++) {
            const x = from.x + ((to.x - from.x) * i) / n;
            const y = from.y + ((to.y - from.y) * i) / n;
            const where = `${mission.id}: ${what} from ${Math.round(x)},${Math.round(y)} at ${depthM} m`;
            const straight = ground.segmentAdmits(x, y, to.x, to.y, depthM);
            assert.equal(straight, was.segmentAdmits(x, y, to.x, to.y, depthM), where);
            if (straight) continue;
            planned++;
            const reached = pathfinder.findPath(ground, x, y, to.x, to.y, depthM, route);
            const reachedWas = pathfinder.findPath(was, x, y, to.x, to.y, depthM, before);
            assert.equal(reached, reachedWas, where);
            assert.deepEqual(route, before, `${where}: the route it took in rectangles`);
          }
        }
      }
    }
    assert.deepEqual(counts, { 'seeding-deep-furrow': 9, 'seeding-in-writing': 75 });
    assert.ok(planned > 0, 'some leg is refused its straight segment and planned');
  });

  it('plays both missions with no input on the tracks the rectangles gave them', () => {
    // Every positioned entity every 5 s, and every line the mission speaks,
    // keyed by eid less the run's smallest: bitecs numbers entities across
    // worlds, so the second run's eids start where the first's stopped. To
    // the tide, because each plays in a second or two.
    const positioned = defineQuery([Position]);
    const replay = (on: MapDefinition, mission: MissionDefinition) => {
      const match = new Match(on, { mission, fauna: false, seed: 77 });
      const tracks: string[][] = [];
      const lines: string[] = [];
      let base = -1;
      for (let tick = 0; tick <= T(20) && match.missionOver === null; tick++) {
        match.update(STEP_MS);
        match.takeMissionView();
        for (const line of match.takeMissionLines()) lines.push(`${tick} ${line.text}`);
        if (tick % (5 * SIM.TICK_HZ) !== 0) continue;
        const eids = [...positioned(match.world)].sort((a, b) => a - b);
        if (base < 0) base = eids[0]!;
        tracks.push(
          eids.map((e) => `${e - base} ${Position.x[e]},${Position.y[e]}@${Position.depth[e]}`)
        );
      }
      return { tracks, lines, over: match.missionOver };
    };
    for (const mission of missions) {
      const before = replay(boxes, mission);
      const after = replay(map, mission);
      assert.ok(after.over !== null, `${mission.id} never ended`);
      assert.equal(
        after.tracks.length,
        before.tracks.length,
        `${mission.id} ran a different length`
      );
      for (let i = 0; i < before.tracks.length; i++) {
        assert.deepEqual(after.tracks[i], before.tracks[i], `${mission.id} parts at ${i * 5}s`);
      }
      assert.deepEqual(after.lines, before.lines, `${mission.id} spoke differently`);
      assert.deepEqual(after.over, before.over, `${mission.id} closed differently`);
    }
  });
});
