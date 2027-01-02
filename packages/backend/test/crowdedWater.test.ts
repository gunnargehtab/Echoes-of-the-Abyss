/**
 * Hulls in each other's way (docs/systems-depth.md §2, "Round buildings, and into a crowd";
 * #2545, #2547): which makes room for which, where a move ends, and what none of it may show
 * a player.
 *
 * Each scene fails without some one part of the rule. Those that look arbitrary are what is
 * left of a random one, with everything taken out of it that the failure could do without.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { hasComponent } from 'bitecs';
import {
  DEPTH_VISUAL_M_PER_M,
  Faction,
  MOVEMENT,
  ResolutionTier,
  SEPARATION,
  SIM,
  StructureKind,
  UnitKind,
  statsFor,
  structureStatsFor,
  unitRadiusM,
} from '@echoes/shared';
import { FREE_WATER_SLICE } from '../src/sim/maps/freeWaterSlice.ts';
import { mapById } from '../src/sim/maps/index.ts';
import { Match } from '../src/sim/match.ts';
import { inWayAbout } from '../src/sim/systems/separation.ts';
import { SOLID, Terrain } from '../src/sim/terrain.ts';
import { spawnResourceNode, spawnStructure, spawnUnit } from '../src/sim/world.ts';
import {
  Carried,
  DepthOrder,
  Harvester,
  HarvestMode,
  Heading,
  Health,
  MoveOrder,
  Position,
  Pressure,
  Unit,
  Weapon,
} from '../src/sim/components.ts';

type Place = readonly [number, number];
type Hull = readonly [UnitKind, number, number];

const OWN = { slot: 0, faction: Faction.Bathyarch, depth: 600, weaponsCold: true };
const THEIRS = { slot: 1, faction: Faction.Pelagia, depth: 600, weaponsCold: true };

function water(ground?: (terrain: Terrain) => void, widthM = 9000): Match {
  const terrain = new Terrain(widthM, 9000, 250, { floorM: 1800 });
  ground?.(terrain);
  return new Match(undefined, { fauna: false, seed: 3, terrain });
}

const onMap = (id: string): Match => new Match(mapById(id), { fauna: false, seed: 3 });

function hull(match: Match, who: typeof OWN, [kind, x, y]: Hull, depth = who.depth): number {
  return spawnUnit(match.world, { ...who, kind, x, y, depth });
}

function work(match: Match, who: typeof OWN, kind: StructureKind, [x, y]: Place): number {
  const { slot, faction } = who;
  return spawnStructure(match.world, { slot, faction, kind, x, y, prebuilt: true });
}

/** Two Refineries with a gap of `gapM` between them about (3000, 3000). */
function refineries(match: Match, who: typeof OWN, gapM: number): void {
  const offM = structureStatsFor(StructureKind.Refinery).radiusM + gapM / 2;
  for (const side of [-1, 1]) work(match, who, StructureKind.Refinery, [3000, 3000 + side * offM]);
}

/** One tick, with no weather: a storm or a current moves hulls at rest. */
function step(match: Match): void {
  match.world.hazards.length = 0;
  match.update(1000 / SIM.TICK_HZ);
}

function advance(match: Match, seconds: number): void {
  for (let tick = 0; tick < seconds * SIM.TICK_HZ; tick++) step(match);
}

/** Until every move of `hulls` has ended, in seconds, or `limitS`, where it has not. */
function untilEnded(match: Match, hulls: readonly number[], limitS: number): number {
  let tick = 0;
  while (tick < limitS * SIM.TICK_HZ && hulls.some((eid) => MoveOrder.active[eid])) {
    step(match);
    tick++;
  }
  return tick / SIM.TICK_HZ;
}

/** Until `done`, which has to be within a minute. */
function until(match: Match, done: () => boolean): void {
  for (let tick = 0; !done(); tick++) {
    assert.ok(tick < 60 * SIM.TICK_HZ, 'the premise did not come about in a minute');
    step(match);
  }
}

/**
 * The first contact that the first player hears well enough to fire on, within a minute: or with
 * `at`, the one that it can tell to lie there.
 */
function heard(match: Match, at?: Place): number {
  for (let tick = 0; tick < 60 * SIM.TICK_HZ; tick++) {
    match.world.hazards.length = 0;
    const contacts = match.update(1000 / SIM.TICK_HZ)?.get(0)?.contacts;
    const first = contacts?.find(({ tier, x, y }) => {
      return tier >= ResolutionTier.Bearing && (!at || Math.hypot(x - at[0], y - at[1]) < 1);
    });
    if (first !== undefined) return first.id;
  }
  return assert.fail('the premise: one is heard');
}

const placeOf = (eid: number): Place => [Position.x[eid]!, Position.y[eid]!];
const offM = (eid: number, [x, y]: Place): number =>
  Math.hypot(Position.x[eid]! - x, Position.y[eid]! - y);

/** `count` places round (x, y), `radiusM` off it. */
function ring([x, y]: Place, radiusM: number, count: number): Place[] {
  return Array.from({ length: count }, (_, i) => {
    const turn = (i * 2 * Math.PI) / count;
    return [x + radiusM * Math.cos(turn), y + radiusM * Math.sin(turn)] as const;
  });
}

/** One hull sent past others that lie about: when its move ends, how far short, and what it moves. */
function trip(
  match: Match,
  lie: readonly Hull[],
  whose: typeof OWN,
  mover: Hull,
  to: Place,
  limitS = 200
) {
  const others = lie.map((it) => hull(match, whose, it));
  const lay = others.map(placeOf);
  const eid = hull(match, OWN, mover);
  match.orderMove(0, eid, ...to);
  const seconds = untilEnded(match, [eid], limitS);
  const movedM = Math.max(0, ...others.map((other, i) => offM(other, lay[i]!)));
  return { eid, ended: MoveOrder.active[eid] === 0, seconds, shortM: offM(eid, to), movedM };
}

describe('hulls that shut another in, or out, make room for it (#2547)', () => {
  /** `count` hulls packed side by side about (3000, 3000), the middle one first. */
  function pack(match: Match, kind: UnitKind, count: number): number[] {
    const apartM = 2 * unitRadiusM(kind) + 2;
    const at: Place[] = [];
    for (let q = -3; q <= 3; q++) {
      for (let r = -3; r <= 3; r++) at.push([apartM * (q + r / 2), apartM * r * Math.sqrt(0.75)]);
    }
    at.sort((a, b) => Math.hypot(...a) - Math.hypot(...b) || a[1] - b[1] || a[0] - b[0]);
    return at.slice(0, count).map(([x, y]) => hull(match, OWN, [kind, 3000 + x, 3000 + y]));
  }

  for (const kind of [UnitKind.LightScout, UnitKind.Cruiser, UnitKind.Freighter] as const) {
    it(`out of the middle of its own parked fleet: ${UnitKind[kind]}`, () => {
      const match = water();
      const [middle, ...rest] = pack(match, kind, 7);
      const lay = rest.map(placeOf);
      match.orderMove(0, middle!, 5000, 3300);
      advance(match, 90);
      assert.ok(offM(middle!, [5000, 3300]) < 10, 'it never left');
      // It presses on one no longer than it takes to get round it.
      const movedM = Math.max(...rest.map((eid, i) => offM(eid, lay[i]!)));
      assert.ok(movedM < 3 * unitRadiusM(kind), `it took one along ${movedM.toFixed(0)} m`);
    });
  }

  it('and for seven at once, out of a pack of nineteen', () => {
    const match = water();
    const sent = pack(match, UnitKind.Corvette, 19).slice(0, 7);
    match.orderMoves(0, sent, 5000, 3300);
    advance(match, 90);
    const left = sent.filter((eid) => offM(eid, [5000, 3300]) > 250);
    assert.equal(left.length, 0, `${left.length} of 7 never got there`);
    assert.ok(sent.every((eid) => !MoveOrder.active[eid]));
  });

  it('and out of a dead end past those before it, however slowly they make room', () => {
    // Five searches in a row had found others in its way, and it gave up, though it came on.
    const match = water((terrain) => {
      terrain.fillGround(3000, 0, 6000, 9000, { floorM: 100 });
      terrain.fillGround(3000, 3000, 2000, 250, { floorM: 1800 });
    });
    for (const [x, y] of [
      [4761, 3025],
      [4761, 3225],
      [4609, 3025],
      [4609, 3225],
    ] as const) {
      hull(match, OWN, [UnitKind.Bulwark, x, y]);
    }
    const eid = hull(match, OWN, [UnitKind.Bulwark, 4913, 3125]);
    match.orderMove(0, eid, 1500, 3125);
    assert.ok(untilEnded(match, [eid], 250) < 250, 'still under way after 250 s');
    assert.ok(offM(eid, [1500, 3125]) < 10, `${offM(eid, [1500, 3125]).toFixed(0)} m short`);
  });

  it('and no longer than it has no way round: then it moves them no more', () => {
    const lie: Hull[] = [
      [UnitKind.LightScout, 3106, 3126],
      [UnitKind.Tender, 3087, 3010],
      [UnitKind.Cruiser, 2911, 2930],
      [UnitKind.Cruiser, 2892, 3082],
      [UnitKind.Harvester, 3173, 3068],
      [UnitKind.Tender, 3001, 3102],
    ];
    const out = trip(water(), lie, OWN, [UnitKind.Tender, 2997, 3016], [4367, 3482]);
    assert.ok(out.shortM < 10, `${out.shortM.toFixed(0)} m short`);
    assert.ok(out.movedM < 40, `it took one along ${out.movedM.toFixed(0)} m`);
  });

  it('and sails on along the way it is on, and not back for the way round there is then', () => {
    // In the Second Chord the bow that had to stay on the node swung off it, and the tone was lost.
    const match = water();
    for (const at of ring([3000, 3000], 134, 6)) hull(match, OWN, [UnitKind.Cruiser, ...at]);
    const eid = hull(match, OWN, [UnitKind.Cruiser, 3000, 3000]);
    match.orderMove(0, eid, 5000, 3000);
    let swungRad = 0;
    while (offM(eid, [5000, 3000]) > 60 && match.world.tick < 90 * SIM.TICK_HZ) {
      step(match);
      swungRad = Math.max(swungRad, Math.abs(Heading.rad[eid]!));
    }
    assert.ok(offM(eid, [5000, 3000]) <= 60, 'it never got there');
    const swungDeg = (swungRad * 180) / Math.PI;
    assert.ok(swungDeg < 30, `its bow swung ${swungDeg.toFixed(0)}° off its course`);
  });

  for (const [whose, them] of [
    ['its own navy', OWN],
    ['another', THEIRS],
  ] as const) {
    it(`through a passage that two parked hulls of ${whose} fill`, () => {
      const match = water((terrain) => {
        terrain.fillGround(3500, 0, 500, 9000, { floorM: 100 });
        terrain.fillGround(3500, 3000, 500, 250, { floorM: 1800 });
      });
      const lie: Hull[] = [
        [UnitKind.Cruiser, 3750, 3070],
        [UnitKind.Cruiser, 3750, 3180],
      ];
      const past = trip(match, lie, them, [UnitKind.Corvette, 2700, 3125], [4800, 3125]);
      assert.ok(past.shortM < 10, `${past.shortM.toFixed(0)} m short`);
    });
  }

  it('to a free place just behind two of them, and not only as far as them', () => {
    // No way that led less than 60 m on was one, and it ended 45 m short.
    const lie = [2934, 3066].map((y) => [UnitKind.LightScout, 3000, y] as const);
    const past = trip(water(), lie, OWN, [UnitKind.Corvette, 2000, 3000], [3025, 3000]);
    assert.ok(past.ended && past.shortM < 10, `it ended ${past.shortM.toFixed(0)} m short`);
    assert.ok(past.movedM < 10, `it moved one ${past.movedM.toFixed(0)} m`);
  });

  it('and through three of them, one behind another', () => {
    const lie: Hull[] = [
      [UnitKind.Tender, 7867, 6001],
      [UnitKind.Tender, 7779, 6026],
      [UnitKind.Tender, 7801, 6120],
    ];
    const match = onMap('kelp-labyrinth');
    const past = trip(match, lie, OWN, [UnitKind.Freighter, 6831, 7247], [7798, 5203]);
    assert.ok(past.shortM < 10, `${past.shortM.toFixed(0)} m short`);
  });

  for (const [sent, toM] of [
    ['', null],
    [', though an earlier order had sent them near it', [4030, 4020]],
  ] as const) {
    it(`to a free place that it pushes one of them onto on its way${sent}`, () => {
      // That one lay on its place then, and it ended 262 m short.
      const match = water();
      for (const at of ring([4000, 4000], 165, 6)) {
        const parked = hull(match, OWN, [UnitKind.Freighter, ...at]);
        // Kept off that by each other, they ended their moves about it.
        if (toM !== null) [MoveOrder.x[parked], MoveOrder.y[parked]] = toM;
      }
      const eid = hull(match, OWN, [UnitKind.Freighter, 5200, 4000]);
      match.orderMove(0, eid, 4000, 4000);
      assert.ok(untilEnded(match, [eid], 120) < 120, 'still under way after 120 s');
      assert.ok(offM(eid, [4000, 4000]) < 10, `${offM(eid, [4000, 4000]).toFixed(0)} m short`);
    });
  }

  it('but one that lay on the place before keeps that', () => {
    const match = water();
    const first = hull(match, OWN, [UnitKind.Corvette, 3286, 2627]);
    for (const it of [
      [UnitKind.Bulwark, 2978, 2752],
      [UnitKind.Corvette, 3210, 2867],
      [UnitKind.LightScout, 3191, 2683],
    ] as const) {
      hull(match, OWN, it);
    }
    const eid = hull(match, OWN, [UnitKind.Cruiser, 3021, 2893]);
    match.orderMove(0, eid, 3320, 2669);
    assert.ok(untilEnded(match, [eid], 60) < 60, 'still under way after 60 s');
    assert.ok(
      offM(eid, [3320, 2669]) < 110,
      `it ended ${offM(eid, [3320, 2669]).toFixed(0)} m off`
    );
    assert.ok(offM(first, [3286, 2627]) < 1, 'it pushed that one off it');
  });

  it('and out of its parked fleet, though one it was sent with lies on their place by then', () => {
    const match = water();
    for (const at of ring([3000, 3000], 2 * unitRadiusM(UnitKind.Cruiser) + 3, 6)) {
      hull(match, OWN, [UnitKind.Cruiser, ...at]);
    }
    const sent = [
      hull(match, OWN, [UnitKind.Cruiser, 4500, 3020]),
      hull(match, OWN, [UnitKind.Cruiser, 3000, 3000]),
    ];
    match.orderMoves(0, sent, 4500, 3000);
    assert.ok(untilEnded(match, sent, 90) < 90, 'one is still under way after 90 s');
    for (const eid of sent) {
      assert.ok(offM(eid, [4500, 3000]) < 200, `${offM(eid, [4500, 3000]).toFixed(0)} m off`);
    }
  });

  it('round two buildings, by the side that they fill', () => {
    // Straight on it is in the notch between the buildings, where a move with no way ends.
    const match = water((terrain) => {
      terrain.fillGround(2750, 0, 500, 2500, { floorM: 100 });
      terrain.fillGround(2750, 3500, 500, 5500, { floorM: 100 });
    });
    refineries(match, OWN, 40);
    const lie: Hull[] = [
      [UnitKind.Cruiser, 3000, 2600],
      [UnitKind.Cruiser, 3000, 3400],
    ];
    const past = trip(match, lie, OWN, [UnitKind.Corvette, 2500, 3000], [4000, 3000]);
    assert.ok(past.shortM < 10, `${past.shortM.toFixed(0)} m short`);
  });

  it('out of its fleet for a place that another lies on, and not to the nearest gap in it', () => {
    const fleet = ring([3000, 3000], 125, 6).map((at) => [UnitKind.Cruiser, ...at] as const);
    const lie: Hull[] = [...fleet, [UnitKind.Corvette, 4000, 3000]];
    const out = trip(water(), lie, OWN, [UnitKind.LightScout, 3000, 3000], [4000, 3000]);
    assert.ok(out.ended && out.shortM < 110, `it ended ${out.shortM.toFixed(0)} m off`);
  });

  it('but not where a building shuts the way whatever they do', () => {
    // The only gap in a wall, and one parked before it: it took that one 100 m along the wall.
    const match = water((terrain) => {
      terrain.fillGround(3500, 0, 250, 9000, { floorM: 100 });
      terrain.fillGround(3500, 3000, 250, 250, { floorM: 1800 });
    });
    work(match, OWN, StructureKind.Refinery, [3625, 3125]);
    const lie: Hull[] = [[UnitKind.LightScout, 3463, 3065]];
    const past = trip(match, lie, OWN, [UnitKind.LightScout, 2500, 3125], [5000, 3125], 60);
    assert.ok(past.ended, 'still under way after 60 s');
    assert.ok(past.movedM < 1, `it moved one ${past.movedM.toFixed(0)} m`);
  });

  for (const behind of ['a building', 'rock'] as const) {
    it(`nor where ${behind} shuts a passage some way behind them`, () => {
      const match = water((terrain) => {
        terrain.fillGround(3000, 0, 6000, 9000, { floorM: 100 });
        const longM = behind === 'rock' ? 2500 : 6000;
        terrain.fillGround(3000, 3000, longM, 250, { floorM: 1800 });
      });
      if (behind === 'a building') work(match, OWN, StructureKind.Refinery, [4400, 3125]);
      const lie: Hull[] = [[UnitKind.Bulwark, 4000, 3125]];
      const sent = trip(match, lie, OWN, [UnitKind.Bulwark, 3200, 3125], [7000, 3125], 90);
      assert.ok(sent.ended, 'still under way after 90 s');
      assert.ok(sent.movedM < 1, `it moved one ${sent.movedM.toFixed(0)} m`);
    });
  }

  /** One in the middle of six parked ones of its kind. */
  function ringedIn(match: Match, who: typeof OWN, [kind, x, y]: Hull, depth: number): number {
    for (const at of ring([x, y], 2 * unitRadiusM(kind) + 3, 6)) {
      hull(match, who, [kind, ...at], depth);
    }
    return hull(match, who, [kind, x, y], depth);
  }

  it('but where its route climbs close by, though it can do that in its berth', () => {
    // Up to its next leg it did, sank back to the ground under it, and climbed again, for good.
    const match = new Match(FREE_WATER_SLICE, { fauna: false, seed: 3 });
    const eid = ringedIn(match, OWN, [UnitKind.Cruiser, 3345, 1717], 570);
    match.orderMove(0, eid, 2839, 757, false, 400);
    assert.ok(untilEnded(match, [eid], 90) < 90, 'still under way after 90 s');
    assert.ok(offM(eid, [2839, 757]) < 10, `${offM(eid, [2839, 757]).toFixed(0)} m short`);
  });

  it('but where its way on is out of sight past a corner of rock that its route cuts', () => {
    const match = onMap('ventfront-divide');
    const eid = ringedIn(match, OWN, [UnitKind.Harvester, 3508, 4715], 1300);
    const floorM = match.world.terrain.floorAt(1887, 2325);
    match.orderMove(0, eid, 1887, 2325, false, floorM);
    assert.ok(untilEnded(match, [eid], 120) < 120, 'still under way after two minutes');
    assert.ok(offM(eid, [1887, 2325]) < 10, `${offM(eid, [1887, 2325]).toFixed(0)} m short`);
  });

  it('and where a building shuts the nearer of two gaps, and the other is out of sight', () => {
    const match = water((terrain) => {
      terrain.fillGround(0, 4750, 9000, 250, SOLID);
      terrain.fillGround(3000, 4750, 250, 250, { floorM: 1800 });
      terrain.fillGround(4000, 4750, 500, 250, { floorM: 1800 });
    });
    work(match, OWN, StructureKind.Refinery, [3125, 4875]);
    const eid = ringedIn(match, OWN, [UnitKind.Cruiser, 2225, 6000], 600);
    match.orderMove(0, eid, 3125, 3375);
    assert.ok(untilEnded(match, [eid], 150) < 150, 'still under way after 150 s');
    assert.ok(offM(eid, [3125, 3375]) < 10, `${offM(eid, [3125, 3375]).toFixed(0)} m short`);
  });

  it('and for one told to fire on a ship where it cannot go itself', () => {
    // Up on a shelf. It has that in range from the foot, and stayed in its berth for good.
    const match = water((terrain) => {
      terrain.fillGround(0, 0, 9000, 9000, { floorM: 1400 });
      terrain.fillGround(6000, 0, 3000, 9000, { floorM: 700 });
    });
    match.addPlayer(0, Faction.Bathyarch);
    match.addPlayer(1, Faction.Pelagia);
    const eid = ringedIn(
      match,
      { ...OWN, weaponsCold: false },
      [UnitKind.Cruiser, 3000, 4500],
      1370
    );
    for (const x of [5200, 6400]) hull(match, OWN, [UnitKind.LightScout, x, 5400], 400);
    const prey = hull(match, THEIRS, [UnitKind.Freighter, 6300, 4500], 670);
    match.orderAttackContact(0, eid, heard(match));
    const unhurt = Health.hp[prey]!;
    for (let tick = 0; Health.hp[prey] === unhurt; tick++) {
      assert.ok(
        tick < 120 * SIM.TICK_HZ,
        `no shot in two minutes, ${placeOf(eid).map(Math.round)}`
      );
      step(match);
    }
  });

  for (const filled of [false, true]) {
    const whose = filled ? 'that two of its own fill' : 'off its straight line, and nobody by';
    it(`and through a tunnel that a dive of 20 m opens, ${whose}`, () => {
      // Its route was found at 890 m, where the tunnel's roof shuts it, and was kept for that little.
      const match = water((terrain) => {
        terrain.fillGround(4000, 0, 500, 9000, SOLID);
        terrain.fillGround(4000, 3500, 500, 250, { floorM: 1800, ceilingM: 900 });
      });
      const lie = filled ? [3560, 3692] : [];
      for (const y of lie) hull(match, OWN, [UnitKind.Cruiser, 4250, y], 1200);
      const eid = hull(match, OWN, [UnitKind.Corvette, 3300, 4125], 890);
      match.orderMove(0, eid, 5300, 4125, false, 910, 0, true);
      assert.ok(untilEnded(match, [eid], 90) < 90, 'still under way after 90 s');
      assert.ok(offM(eid, [5300, 4125]) < 10, `${offM(eid, [5300, 4125]).toFixed(0)} m short`);
    });
  }

  /** One told to climb to 400 m, sent from the deep past `lie` to a place on a shelf `to` the west. */
  function climb(kind: UnitKind, lie: readonly Place[], from: Place, to: Place): void {
    const match = water((terrain) => {
      terrain.fillGround(0, 0, 4500, 9000, { floorM: 700 });
      for (const y of [3750, 4250]) terrain.fillGround(4500, y, 250, 250, { floorM: 700 });
    });
    const lain = lie.map((at) => hull(match, OWN, [kind, ...at], 1770));
    const eid = hull(match, OWN, [kind, ...from], 1770);
    match.orderMove(0, eid, ...to, false, 400, 0, true);
    assert.ok(untilEnded(match, [eid], 120) < 120, 'still under way after two minutes');
    assert.ok(offM(eid, to) < 10, `${offM(eid, to).toFixed(0)} m short`);
    const movedM = Math.max(...lain.map((it, i) => offM(it, lie[i]!)));
    assert.ok(movedM < 1, `it moved one ${movedM.toFixed(0)} m`);
  }

  it('nor at the foot of a shelf that it has to climb to first', () => {
    const lie: Place[] = [
      [4560, 3000],
      [4560, 3130],
    ];
    climb(UnitKind.Cruiser, lie, [6000, 3060], [4200, 3060]);
  });

  it('nor on its way to that foot, where it climbs already', () => {
    climb(UnitKind.Freighter, [[4700, 4150]], [4700, 3600], [4500, 4300]);
  });

  it('nor for one whose climb takes it past them', () => {
    // Between shelves and a turret, with a Harvester in the one way out.
    const match = water((terrain) => {
      for (const [x, y] of [
        [5250, 4750],
        [6000, 5000],
        [6250, 5250],
      ] as const) {
        terrain.fillGround(x, y, 250, 250, { floorM: 700 });
      }
    });
    work(match, OWN, StructureKind.SentinelTurret, [6041, 5335]);
    const parked = hull(match, OWN, [UnitKind.Harvester, 6215, 5410], 1770);
    const eid = hull(match, OWN, [UnitKind.Cruiser, 6202, 5254], 933);
    match.orderMove(0, eid, 5284, 4983, false, 255, 0, true);
    assert.ok(untilEnded(match, [eid], 60) < 60, 'still under way after a minute');
    assert.ok(offM(eid, [5284, 4983]) < 10, `${offM(eid, [5284, 4983]).toFixed(0)} m short`);
    const movedM = offM(parked, [6215, 5410]);
    assert.ok(movedM < 1, `it moved one ${movedM.toFixed(0)} m`);
  });

  it('but out from under a roof that stops its climb', () => {
    const match = water((terrain) => {
      terrain.fillGround(2000, 2000, 1500, 1500, { floorM: 1800, ceilingM: 900 });
      terrain.fillGround(3600, 0, 5400, 9000, { floorM: 700 });
    });
    for (const at of ring([2750, 2750], 2 * unitRadiusM(UnitKind.Cruiser) + 2, 6)) {
      hull(match, OWN, [UnitKind.Cruiser, ...at], 1200);
    }
    const eid = hull(match, OWN, [UnitKind.Cruiser, 2750, 2750], 1200);
    match.orderMove(0, eid, 6000, 2750, false, 400, 0, true);
    assert.ok(untilEnded(match, [eid], 180) < 180, 'still under way after three minutes');
    assert.ok(offM(eid, [6000, 2750]) < 10, `${offM(eid, [6000, 2750]).toFixed(0)} m short`);
  });

  for (const [whose, them] of [
    ['its own', OWN],
    ['an enemy’s', THEIRS],
  ] as const) {
    it(`beneath a building of ${whose} that it touched on its dive`, () => {
      // On volumetric ground. Taken for in the way at every depth, it left no way at all there.
      const match = water((terrain) => {
        terrain.fillGround(0, 0, 9000, 3000, { floorM: 100 });
        terrain.fillGround(0, 3500, 9000, 5500, { floorM: 100 });
      });
      match.world.volumetric = true;
      work(match, them, StructureKind.Bastion, [3500, 3250]);
      for (const y of [3060, 3250, 3440]) hull(match, OWN, [UnitKind.Cruiser, 3500, y], 900);
      const eid = hull(match, OWN, [UnitKind.Corvette, 3020, 3250]);
      match.orderMove(0, eid, 6000, 3250, false, 900, 0, true);
      assert.ok(untilEnded(match, [eid], 90) < 90, 'still under way after 90 s');
      assert.ok(offM(eid, [6000, 3250]) < 10, `${offM(eid, [6000, 3250]).toFixed(0)} m short`);
    });
  }

  it('for a hauler, off the field it is sent to mine', () => {
    const match = water();
    match.addPlayer(0, Faction.Bathyarch);
    const node = spawnResourceNode(match.world, 5000, 6500);
    const lies = hull(match, OWN, [UnitKind.Cruiser, 5000, 6500]);
    const eid = hull(match, OWN, [UnitKind.Harvester, 4300, 6500]);
    match.orderHarvest(0, eid, node);
    advance(match, 40);
    assert.ok(Harvester.cargo[eid]! > 0, 'it mined nothing');
    assert.ok(offM(lies, [5000, 6500]) < 130, 'and no farther off than it had to be');
  });

  it('and off one at the edge of a shelf, which it mines from the deep beside', () => {
    const match = water((terrain) => terrain.fillGround(5000, 0, 4000, 9000, { floorM: 700 }));
    match.addPlayer(0, Faction.Bathyarch);
    const node = spawnResourceNode(match.world, 5030, 5000);
    const lies = hull(match, OWN, [UnitKind.Cruiser, 5000, 5000], 670);
    const eid = hull(match, OWN, [UnitKind.Harvester, 4300, 5000], 1770);
    match.orderHarvest(0, eid, node);
    advance(match, 115);
    assert.ok(Harvester.cargo[eid]! > 0, 'it mined nothing');
    assert.ok(offM(lies, [5000, 5000]) < 50, 'and no farther off than it had to be');
  });

  it('but not one parked by the field, where it can mine from beside that', () => {
    const match = water();
    match.addPlayer(0, Faction.Bathyarch);
    const node = spawnResourceNode(match.world, 5000, 6500);
    const lies = hull(match, OWN, [UnitKind.Cruiser, 4905, 6500]);
    const eid = hull(match, OWN, [UnitKind.Harvester, 4300, 6500]);
    match.orderHarvest(0, eid, node);
    advance(match, 40);
    assert.ok(Harvester.cargo[eid]! > 0, 'it mined nothing');
    assert.ok(offM(lies, [4905, 6500]) < 1, `it was moved ${offM(lies, [4905, 6500])} m`);
  });

  it('for a hull that boards a transport, but the transport is never pushed', () => {
    const match = water();
    const carrier = hull(match, OWN, [UnitKind.Freighter, 5000, 6500]);
    for (const at of ring([5000, 6500], 147, 6)) hull(match, OWN, [UnitKind.Cruiser, ...at]);
    const eid = hull(match, OWN, [UnitKind.Corvette, 4300, 6500]);
    match.orderEmbark(0, eid, carrier);
    advance(match, 60);
    assert.ok(hasComponent(match.world, Carried, eid), 'it never got aboard');

    // One that has yet to rise to its depth lies alongside for as long, and took it along. With a
    // ring of others about the transport, those that it pushes aside press on that a little.
    for (const [count, mostM] of [
      [0, 1],
      [6, 20],
    ] as const) {
      const other = water();
      const transport = hull(other, OWN, [UnitKind.Freighter, 5000, 6500], 300);
      for (const at of ring([5000, 6500], 147, count)) {
        hull(other, OWN, [UnitKind.Cruiser, ...at]);
      }
      const bulwark = hull(other, OWN, [UnitKind.Bulwark, 4600, 6500], 1400);
      other.orderEmbark(0, bulwark, transport);
      advance(other, 60);
      assert.ok(!hasComponent(other.world, Carried, bulwark), 'the premise: it is not aboard yet');
      const movedM = offM(transport, [5000, 6500]);
      assert.ok(movedM < mostM, `it was pushed ${movedM.toFixed(0)} m by the hull that boards it`);
    }
  });

  it('nor those by a transport, where another side of it is open', () => {
    // It has yet to rise to the depth of that, and comes alongside for it.
    const match = water();
    const carrier = hull(match, OWN, [UnitKind.Freighter, 5000, 6500], 300);
    const places: Place[] = [
      [4852, 6435],
      [4852, 6570],
    ];
    const lie = places.map((at) => hull(match, OWN, [UnitKind.Cruiser, ...at]));
    const eid = hull(match, OWN, [UnitKind.Corvette, 4300, 6500], 900);
    match.orderEmbark(0, eid, carrier);
    advance(match, 60);
    assert.ok(hasComponent(match.world, Carried, eid), 'it is not aboard');
    const movedM = Math.max(...lie.map((it, i) => offM(it, places[i]!)));
    assert.ok(movedM < 1, `it moved one ${movedM.toFixed(0)} m`);
  });

  /**
   * One that is told to attack the first of `lie`, an enemy's ships at rest `lieM` deep, for a
   * minute and a half or till it fires: whether it did and when, how near it is to that, and how
   * far they were moved.
   */
  function attack(
    match: Match,
    hunter: Hull,
    depthM: number,
    lie: readonly Hull[],
    { lieM = 1770, boxed = false, follows = false } = {}
  ) {
    match.addPlayer(0, Faction.Bathyarch);
    match.addPlayer(1, Faction.Pelagia);
    const places = lie.map(([, ...at]) => at);
    const armed = { ...OWN, weaponsCold: false };
    const eid = (boxed ? ringedIn : hull)(match, armed, hunter, depthM);
    // An ear over it, so that it is heard throughout.
    hull(match, OWN, [UnitKind.LightScout, places[0]![0], places[0]![1] + 300], 300);
    const theirs = lie.map((it) => hull(match, THEIRS, it, lieM));
    const [prey] = theirs;
    match.orderAttackContact(0, eid, heard(match, places[0]));
    assert.equal(Weapon.orderedTargetEid[eid], prey, 'the premise: it is sent after that one');
    if (follows) DepthOrder.follow[eid] = 1;
    const fires = () => Weapon.cooldownRemainingS[eid]! > 0;
    let tick = 0;
    for (; tick < 90 * SIM.TICK_HZ && !fires(); tick++) step(match);
    const hunters = [eid, ...(match.world.flights.get(eid) ?? [])];
    return {
      fired: fires(),
      seconds: tick / SIM.TICK_HZ,
      nearM: Math.min(...hunters.map((it) => offM(it, placeOf(prey!)))),
      movedM: Math.max(...theirs.map((it, i) => offM(it, places[i]!))),
    };
  }

  for (const [hunter, depthM, lieM] of [
    [UnitKind.LightScout, 300, 1770],
    [UnitKind.Gantry, 600, 1770],
    // Its gun reaches 900 m: as far down as that lies, and not from beside it as well.
    [UnitKind.Cruiser, 600, 1495],
  ] as const) {
    it(`but not the ship it attacks, too far below to fire on: ${UnitKind[hunter]}`, () => {
      // Over it, it pressed on for good, and drove that off at 60 m/s. So did a Gantry's craft.
      const lie: Hull[] = [[UnitKind.Dredge, 4500, 4500]];
      const { nearM, movedM } = attack(water(), [hunter, 3600, 4500], depthM, lie, { lieM });
      assert.ok(movedM < 1, `it drove that ${movedM.toFixed(0)} m off`);
      assert.ok(nearM < 130, `the premise: it comes up to that, ${nearM.toFixed(0)} m`);
    });
  }

  /** One of `kind` at (x, 4500) in the thick of its fleet, all of which touch. */
  const amid = (kind: UnitKind, x: number): Hull[] => {
    const about = ring([x, 4500], 2 * unitRadiusM(kind) + 3, 6);
    return [[kind, x, 4500], ...about.map((at): Hull => [kind, ...at])];
  };

  it('nor those about that, where it does no good to get past them: only out of its berth', () => {
    const scout: Hull = [UnitKind.LightScout, 3300, 4500];
    const lie = amid(UnitKind.Cruiser, 4500);
    const { nearM, movedM } = attack(water(), scout, 300, lie, { boxed: true });
    assert.ok(movedM < 1, `it moved one ${movedM.toFixed(0)} m`);
    assert.ok(nearM < 250, `it did not come up to them, ${nearM.toFixed(0)} m`);
  });

  it('but where it can fire from nearer, they do', () => {
    // It has that in range in the plan, and 50 m too far off for the depth between them.
    const corvette: Hull = [UnitKind.Corvette, 4050, 4500];
    const lie: Hull[] = [[UnitKind.Freighter, 4500, 4500]];
    const { fired } = attack(water(), corvette, 600, lie, { lieM: 1000, boxed: true });
    assert.ok(fired, 'it never fired');
  });

  /** Ground 700 m down to the west of x 4250, and the deep beside that. */
  const beside = () => water((terrain) => terrain.fillGround(0, 0, 4250, 9000, { floorM: 700 }));

  it('and off a shelf, for a ship in the deep beside that: it comes down to that, and fires', () => {
    // As deep as it lies now it has that out of range from anywhere.
    const corvette: Hull = [UnitKind.Corvette, 3950, 4500];
    const lie: Hull[] = [[UnitKind.Freighter, 4450, 4500]];
    const { fired, movedM } = attack(beside(), corvette, 670, lie, { boxed: true, follows: true });
    assert.ok(fired, 'it never fired');
    assert.ok(movedM < 1, `it moved that ${movedM.toFixed(0)} m`);
  });

  it('and to where it can come down, where that lies at the very foot', () => {
    // Against it, and over the shelf still, it stood there for good.
    const corvette: Hull = [UnitKind.Corvette, 3700, 4500];
    const lie: Hull[] = [[UnitKind.Freighter, 4300, 4500]];
    const { fired, movedM } = attack(beside(), corvette, 670, lie, { follows: true });
    assert.ok(fired, 'it never fired');
    assert.ok(movedM < 1, `it moved that ${movedM.toFixed(0)} m`);
  });

  it('and over a ridge that keeps it from coming down where it lies, in the dip before that', () => {
    const match = water((terrain) => terrain.fillGround(4250, 0, 250, 9000, { floorM: 700 }));
    const cruiser: Hull = [UnitKind.Cruiser, 4150, 4500];
    const lie: Hull[] = [[UnitKind.Freighter, 4800, 4500]];
    const { fired } = attack(match, cruiser, 670, lie, { boxed: true, follows: true });
    assert.ok(fired, 'it never fired');
  });

  it('but not in a dip this side of a ridge: it would have to climb again', () => {
    // On its way round three buildings it did, and came ten seconds later.
    const match = water((terrain) => {
      terrain.fillGround(0, 0, 3000, 9000, { floorM: 700 });
      terrain.fillGround(3750, 0, 250, 9000, { floorM: 700 });
    });
    for (const y of [4240, 4500, 4760]) work(match, OWN, StructureKind.Foundry, [3050, y]);
    const corvette: Hull = [UnitKind.Corvette, 2600, 4500];
    const lie: Hull[] = [[UnitKind.Freighter, 4450, 4500]];
    const { fired, seconds } = attack(match, corvette, 670, lie, { follows: true });
    assert.ok(fired && seconds < 46, `it took ${seconds.toFixed(0)} s`);
  });

  for (const kind of [UnitKind.Freighter, UnitKind.Corvette]) {
    it(`and comes down beside a fleet that lies there, and not in through it: ${UnitKind[kind]}s`, () => {
      const scout: Hull = [UnitKind.LightScout, 3600, 4500];
      const lie = amid(kind, 4700);
      const { fired, movedM } = attack(beside(), scout, 670, lie, { follows: true });
      assert.ok(fired, 'it never fired');
      assert.ok(movedM < 1, `it moved one ${movedM.toFixed(0)} m`);
    });
  }

  it('nor in among one over ground that it is not rated for, and does not go down to', () => {
    const match = water((terrain) => {
      terrain.fillGround(0, 0, 4250, 9000, { floorM: 1400 });
      terrain.fillGround(4250, 0, 4750, 9000, { floorM: 2600 });
    });
    const corvette: Hull = [UnitKind.Corvette, 3700, 4500];
    const lie = amid(UnitKind.Cruiser, 4700);
    const { movedM } = attack(match, corvette, 1370, lie, { lieM: 2570, follows: true });
    assert.ok(movedM < 1, `it moved one ${movedM.toFixed(0)} m`);
  });

  it('and one that lies where it was heard last makes room, when it is heard no more', () => {
    // It comes to look there, and its order ends once it has.
    const match = water();
    match.addPlayer(0, Faction.Bathyarch);
    match.addPlayer(1, Faction.Pelagia);
    const armed = { ...OWN, weaponsCold: false };
    const eid = hull(match, armed, [UnitKind.Corvette, 3600, 4500]);
    hull(match, OWN, [UnitKind.LightScout, 4500, 4800], 300);
    const prey = hull(match, THEIRS, [UnitKind.Freighter, 4500, 4500], 1770);
    match.orderAttackContact(0, eid, heard(match, [4500, 4500]));
    [Position.x[prey], Position.y[prey]] = [4500, 1000];
    hull(match, OWN, [UnitKind.Cruiser, 4500, 4500]);
    until(match, () => Weapon.orderedTargetEid[eid] === 0);
  });

  it('and those launched on one spot part every way, and do not end in a line', () => {
    const match = water();
    const stack = Array.from({ length: 6 }, () =>
      hull(match, OWN, [UnitKind.Corvette, 3000, 3000])
    );
    advance(match, 10);
    for (const at of [Position.x, Position.y]) {
      const along = stack.map((eid) => at[eid]!);
      const wideM = Math.max(...along) - Math.min(...along);
      assert.ok(wideM > unitRadiusM(UnitKind.Corvette), `${wideM.toFixed(0)} m wide`);
    }
  });

  it('and two at rest that lie in one another part as fast as they did', () => {
    const match = water();
    const pair = [3000, 3010].map((x) => hull(match, OWN, [UnitKind.Cruiser, x, 3000]));
    advance(match, 0.25);
    const apartM = offM(pair[0]!, placeOf(pair[1]!));
    assert.ok(apartM > 2 * unitRadiusM(UnitKind.Cruiser) - 1, `${apartM.toFixed(0)} m apart`);
  });

  for (const [where, volumetric, toM] of [
    ['nobody', false, undefined],
    ['nobody on volumetric ground either', true, undefined],
    ['nobody there as it dives', true, 1800],
  ] as const) {
    it(`but one that sets out from inside another draws clear at its ease, and moves ${where}`, () => {
      // Hulls of one yard are launched at one point: the second has somewhere to go.
      const match = water();
      match.world.volumetric = volumetric;
      const parked = hull(match, OWN, [UnitKind.Cruiser, 3000, 3000]);
      advance(match, 1);
      const eid = hull(match, OWN, [UnitKind.Cruiser, 3005, 3000]);
      match.orderMove(0, eid, 5000, 3000, false, toM);
      const mostM = (statsFor(UnitKind.Cruiser).speed + SEPARATION.EASE_OUT_MPS) / SIM.TICK_HZ;
      for (let tick = 0; tick < 3 * SIM.TICK_HZ; tick++) {
        const was = placeOf(eid);
        step(match);
        assert.ok(offM(eid, was) < mostM + 0.01, `${offM(eid, was).toFixed(1)} m in one tick`);
      }
      assert.ok(offM(eid, placeOf(parked)) >= 2 * unitRadiusM(UnitKind.Cruiser), 'it is not clear');
      assert.ok(offM(parked, [3000, 3000]) < 0.01, 'it moved the other');
    });
  }

  it('and shut in there by others, it and the one it lay in part at that ease as well', () => {
    const match = water();
    const lie = [[3000, 3000] as const, ...ring([3000, 3000], 134, 6)];
    const all = lie.map((at) => hull(match, OWN, [UnitKind.Cruiser, ...at]));
    const eid = hull(match, OWN, [UnitKind.Cruiser, 3005, 3000]);
    match.orderMove(0, eid, 5000, 3000);
    let mostM = 0;
    for (let tick = 0; tick < 5 * SIM.TICK_HZ; tick++) {
      const was = [...all, eid].map(placeOf);
      step(match);
      mostM = Math.max(mostM, ...[...all, eid].map((it, i) => offM(it, was[i]!)));
    }
    assert.ok(mostM < 5, `one went ${mostM.toFixed(0)} m in a tick`);
    assert.ok(offM(eid, [3000, 3000]) > 60, 'the premise: it is let out');
  });

  it('and one pushed on by those behind it is not pushed into one at rest', () => {
    const match = water();
    const parked = hull(match, OWN, [UnitKind.Cruiser, 3000, 3000]);
    const column = [0, 1, 2, 3].map((i) => {
      return hull(match, OWN, [UnitKind.LightScout, 2200 - 61 * i, 3000]);
    });
    match.orderMoves(0, column, 4000, 3000);
    const clearM = unitRadiusM(UnitKind.Cruiser) + unitRadiusM(UnitKind.LightScout);
    let nearM = Infinity;
    for (let tick = 0; tick < 20 * SIM.TICK_HZ; tick++) {
      step(match);
      for (const eid of column) nearM = Math.min(nearM, offM(eid, placeOf(parked)));
    }
    assert.ok(nearM > clearM - 0.01, `one lay ${(clearM - nearM).toFixed(1)} m inside it`);
    assert.ok(nearM < clearM + 1, 'the premise: they passed it by');
  });

  it('nor is one at rest pushed by one that comes down on it, its move ended and its dive not', () => {
    const match = onMap('kelp-labyrinth');
    const lie = [
      [4000, 7000, 1300],
      [4140, 7060, 1600],
    ].map(([x, y, depth]) => hull(match, OWN, [UnitKind.Cruiser, x!, y!], depth));
    const lay = lie.map(placeOf);
    const eid = hull(match, OWN, [UnitKind.Cruiser, 4500, 7000]);
    match.orderMove(0, eid, 4000, 7000, false, 1300);
    assert.ok(untilEnded(match, [eid], 30) < 30, 'still under way after 30 s');
    assert.ok(Position.depth[eid]! < 1200, 'the premise: it dives still');
    advance(match, 20);
    assert.equal(Position.depth[eid], 1300);
    const movedM = Math.max(...lie.map((it, i) => offM(it, lay[i]!)));
    assert.ok(movedM < 1, `it moved one ${movedM.toFixed(0)} m`);
  });

  it('and one that dives in among its own fleet does not come to lie in one of that', () => {
    // It had nowhere to go, and lay in one for 20 s. Once its move had ended the two sprang apart.
    const match = onMap('kelp-labyrinth');
    const fleet = (
      [
        [UnitKind.Clarion, 2305, 4233],
        [UnitKind.Clarion, 2373, 4366],
        [UnitKind.Lure, 2450, 4216],
        [UnitKind.Freighter, 2207, 4384],
        [UnitKind.Responsory, 2246, 4151],
      ] as const
    ).map((it) => hull(match, OWN, it, match.world.terrain.floorAt(it[1], it[2]) - 30));
    match.orderMoves(0, fleet, 2988, 5500, false, match.world.terrain.floorAt(2988, 5500));
    let inTicks = 0;
    while (fleet.some((eid) => MoveOrder.active[eid])) {
      assert.ok(match.world.tick < 200 * SIM.TICK_HZ, 'still under way after 200 s');
      step(match);
      for (const [i, a] of fleet.entries()) {
        for (const b of fleet.slice(0, i)) {
          const apartM = (Position.depth[a]! - Position.depth[b]!) * DEPTH_VISUAL_M_PER_M;
          const alongM = unitRadiusM(Unit.kind[a]!) + unitRadiusM(Unit.kind[b]!);
          const keepM = Math.sqrt(Math.max(0, alongM ** 2 - apartM ** 2));
          if (offM(a, placeOf(b)) < keepM / 2) inTicks++;
        }
      }
    }
    assert.ok(inTicks < SIM.TICK_HZ / 2, `one lay in another for ${inTicks} ticks`);
  });
});

describe('a way round shows its player nothing they have not met (#2547)', () => {
  /** Where a Cruiser is each tick, sent past two parked hulls with something of an enemy's beyond. */
  function track(beyond: 'nothing' | 'hulls' | 'a building'): Place[] {
    const match = water();
    for (const y of [2932, 3068]) hull(match, OWN, [UnitKind.Cruiser, 3000, y]);
    const eid = hull(match, OWN, [UnitKind.Cruiser, 2600, 3000]);
    for (let i = 0; beyond === 'hulls' && i < 7; i++) {
      hull(match, THEIRS, [UnitKind.Cruiser, 4000, 2610 + i * 130]);
    }
    if (beyond === 'a building') work(match, THEIRS, StructureKind.Bastion, [4000, 3000]);
    match.orderMove(0, eid, 5400, 3000);
    let turns = 0;
    const at: Place[] = [];
    for (let tick = 0; tick < 22 * SIM.TICK_HZ; tick++) {
      step(match);
      turns += match.world.paths.get(eid)?.detour.length ?? 0;
      at.push(placeOf(eid));
    }
    assert.ok(turns > 0, 'the premise: it is given a way round');
    return at;
  }

  for (const beyond of ['hulls', 'a building'] as const) {
    it(`its course is the same with ${beyond} of an enemy's a kilometre on`, () => {
      const clear = track('nothing');
      const bent = track(beyond).findIndex(([x, y], i) => x !== clear[i]![0] || y !== clear[i]![1]);
      assert.equal(bent, -1, `it turned aside at ${(bent / SIM.TICK_HZ).toFixed(1)} s`);
    });
  }

  it('nor do those of a fleet go otherwise for an enemy’s ships five kilometres off', () => {
    // Those that touch were parted in another order, for how much of the map was taken: one of the
    // six ended 120 m from where it had lain with none there.
    function sail(foes: number): Place[][] {
      const match = water();
      const fleet = (
        [
          [2000, 3000],
          [2097, 3005],
          [2183, 3010],
          [2010, 3092],
          [2096, 3097],
          [2182, 3102],
        ] as const
      ).map(([x, y]) => hull(match, OWN, [UnitKind.Cruiser, x, y]));
      for (let i = 0; i < foes; i++) {
        const at = [7000 + 250 * (i % 4), 6000 + 250 * Math.floor(i / 4)] as const;
        hull(match, THEIRS, [UnitKind.LightScout, ...at]);
      }
      match.orderMoves(0, fleet, 3500, 3300);
      return Array.from({ length: 40 * SIM.TICK_HZ }, () => {
        step(match);
        return fleet.map(placeOf);
      });
    }
    const clear = sail(0);
    const bent = sail(12).findIndex((at, tick) => `${at}` !== `${clear[tick]}`);
    assert.equal(bent, -1, `they did otherwise from ${(bent / SIM.TICK_HZ).toFixed(1)} s`);
  });

  it('nor for one of an enemy’s that sinks seven kilometres off', () => {
    // The last of the fleet came into that one's place in the order they are steered and parted in,
    // and one ended 170 m from where it had.
    function sail(sinks: boolean): Place[][] {
      const match = water();
      const theirs = hull(match, THEIRS, [UnitKind.Cruiser, 8500, 8500]);
      const fleet = Array.from({ length: 6 }, (_, i) => {
        const at = [2000 + 100 * (i % 3), 3000 + 100 * Math.floor(i / 3)] as const;
        return hull(match, OWN, [UnitKind.Corvette, ...at]);
      });
      match.orderMoves(0, fleet, 3800, 3600);
      advance(match, 1);
      if (sinks) Health.hp[theirs] = 0;
      const course = Array.from({ length: 60 * SIM.TICK_HZ }, () => {
        step(match);
        return fleet.map(placeOf);
      });
      assert.equal(hasComponent(match.world, Position, theirs), !sinks, 'the premise: it sinks');
      return course;
    }
    const afloat = sail(false);
    const bent = sail(true).findIndex((at, tick) => `${at}` !== `${afloat[tick]}`);
    assert.equal(bent, -1, `they did otherwise from ${(bent / SIM.TICK_HZ).toFixed(1)} s`);
  });

  it('nor between two of its own buildings for one of an enemy’s that is lost as far off', () => {
    function sail(lost: boolean): Place[] {
      const match = water();
      const theirs = work(match, THEIRS, StructureKind.Refinery, [8500, 8500]);
      work(match, OWN, StructureKind.SentinelTurret, [3140, 3020]);
      work(match, OWN, StructureKind.SentinelTurret, [3060, 3180]);
      const eid = hull(match, OWN, [UnitKind.Corvette, 2500, 3100]);
      match.orderMove(0, eid, 4200, 3050);
      advance(match, 1);
      if (lost) Health.hp[theirs] = 0;
      return Array.from({ length: 40 * SIM.TICK_HZ }, () => {
        step(match);
        return placeOf(eid);
      });
    }
    const stands = sail(false);
    const bent = sail(true).findIndex((at, tick) => `${at}` !== `${stands[tick]}`);
    assert.equal(bent, -1, `it did otherwise from ${(bent / SIM.TICK_HZ).toFixed(1)} s`);
  });

  for (const whose of ['its own', 'an enemy’s'] as const) {
    it(`nor does one on the same spot as one of ${whose} part from it otherwise for more of them`, () => {
      // By how many ships the map had had: two Harvesters launched at one Foundry lay elsewhere for
      // a hidden scout that was launched 14 km off.
      function part(foes: number): Place[] {
        const match = water();
        for (let i = 0; i < foes; i++) {
          hull(match, THEIRS, [UnitKind.LightScout, 8500, 8500 - 100 * i]);
        }
        const pair = [OWN, whose === 'its own' ? OWN : THEIRS].map((who) => {
          return hull(match, who, [UnitKind.Harvester, 3000, 3000]);
        });
        advance(match, 5);
        return pair.map(placeOf);
      }
      const alone = part(0);
      assert.ok(Math.hypot(alone[0]![0] - alone[1]![0], alone[0]![1] - alone[1]![1]) > 50, 'apart');
      for (const foes of [1, 2, 3]) assert.deepEqual(part(foes), alone, `with ${foes} far off`);
    });
  }

  it('and it stops no sooner beside its place for one of an enemy’s that lies there', () => {
    // Theirs is at the far side of the place, and neither of the two that are sent there runs into it.
    const lies: Place = [3020, 2936];
    const kinds = [UnitKind.LightScout, UnitKind.Corvette] as const;
    function comeIn(theirs: boolean): Place[][] {
      const match = water();
      if (theirs) hull(match, THEIRS, [UnitKind.LightScout, ...lies]);
      const sent = [
        hull(match, OWN, [kinds[0], 2328, 3328]),
        hull(match, OWN, [kinds[1], 2138, 3320]),
      ];
      match.orderMoves(0, sent, 3000, 3000);
      return Array.from({ length: 30 * SIM.TICK_HZ }, () => {
        step(match);
        return sent.map(placeOf);
      });
    }
    const clear = comeIn(false);
    const hidden = comeIn(true);
    const bent = hidden.findIndex((at, tick) => `${at}` !== `${clear[tick]}`);
    assert.equal(bent, -1, `they did otherwise from ${(bent / SIM.TICK_HZ).toFixed(1)} s`);
    const met = hidden.some((at) => {
      return at.some(([x, y], i) => {
        const keepM = unitRadiusM(kinds[i]!) + unitRadiusM(UnitKind.LightScout);
        return Math.hypot(x - lies[0], y - lies[1]) < keepM;
      });
    });
    assert.ok(!met, 'the premise: neither runs into that one');
  });

  it('and it dives past its own to where one of an enemy’s lies, as it would with none there', () => {
    // On volumetric ground. Ended above for that one, its move would show the player that it is there.
    const to: Place = [1790, 1507];
    function dive(theirs: boolean): number[][] {
      const match = new Match(FREE_WATER_SLICE, { fauna: false, seed: 3 });
      hull(match, OWN, [UnitKind.Cruiser, 1749, 1545]);
      if (theirs) hull(match, THEIRS, [UnitKind.Cruiser, ...to], 1200);
      const eid = hull(match, OWN, [UnitKind.Bulwark, 912, 52]);
      match.orderMove(0, eid, ...to, false, 1200);
      return Array.from({ length: 120 * SIM.TICK_HZ }, () => {
        step(match);
        return [...placeOf(eid), Position.depth[eid]!];
      });
    }
    const clear = dive(false);
    const hidden = dive(true);
    const bent = hidden.findIndex((at, tick) => `${at}` !== `${clear[tick]}`);
    assert.ok(bent >= 0, 'the premise: it meets that one');
    const [x, y, depthM] = clear[bent]!;
    const apartM = Math.hypot(x! - to[0], y! - to[1], (depthM! - 1200) * DEPTH_VISUAL_M_PER_M);
    const keepM = unitRadiusM(UnitKind.Bulwark) + unitRadiusM(UnitKind.Cruiser);
    assert.ok(apartM < keepM, `it did otherwise ${apartM.toFixed(0)} m off that one`);
  });

  it('and it goes on to its next turn as before, though one of an enemy’s stands there', () => {
    // Shut in by its own fleet 2 km off, it gave the turn up and began the climb beyond it.
    function setOut(whose?: typeof OWN): Place[] {
      const match = water((terrain) => {
        terrain.fillGround(3000, 0, 500, 9000, SOLID);
        terrain.fillGround(3000, 3000, 500, 250, { floorM: 900 });
      });
      for (const at of ring([1300, 4700], 134, 6)) {
        hull(match, OWN, [UnitKind.Cruiser, ...at], 1770);
      }
      if (whose) work(match, whose, StructureKind.Refinery, [2875, 3125]);
      const eid = hull(match, OWN, [UnitKind.Cruiser, 1300, 4700], 1770);
      match.orderMove(0, eid, 5000, 3125, false, 1800);
      return Array.from({ length: 25 * SIM.TICK_HZ }, () => {
        step(match);
        assert.equal(Position.depth[eid], 1770, 'it climbs already');
        return placeOf(eid);
      });
    }
    const clear = setOut();
    const bent = setOut(THEIRS).findIndex((at, i) => `${at}` !== `${clear[i]!}`);
    assert.equal(bent, -1, `it did otherwise from ${(bent / SIM.TICK_HZ).toFixed(1)} s`);
    // One of its own it knows of, and holds its depth for the turn all the same.
    setOut(OWN);
  });

  it('and two that meet head-on part as before, though one of an enemy’s stands on their way', () => {
    // Under way, and held for longer than they are, it is in the way of one that touches it. It
    // presses on for good to a field under its own Bastion.
    function meet(theirs: boolean): string[] {
      const match = water();
      match.addPlayer(1, Faction.Pelagia);
      refineries(match, OWN, 160);
      const [a, b] = [2200, 3800].map((x) => hull(match, OWN, [UnitKind.Cruiser, x, 3000]));
      if (theirs) {
        work(match, THEIRS, StructureKind.Bastion, [3000, 3780]);
        const eid = hull(match, THEIRS, [UnitKind.Harvester, 3000, 3500]);
        match.orderHarvest(1, eid, spawnResourceNode(match.world, 3000, 3780));
      }
      match.orderMove(0, a!, 3900, 3000);
      match.orderMove(0, b!, 2100, 3000);
      // Till just before one of them runs into that.
      return Array.from({ length: 35 * SIM.TICK_HZ }, () => {
        step(match);
        return `${placeOf(a!)} ${placeOf(b!)}`;
      });
    }
    const clear = meet(false);
    const bent = meet(true).findIndex((at, i) => at !== clear[i]);
    assert.equal(bent, -1, `they did otherwise from ${(bent / SIM.TICK_HZ).toFixed(1)} s`);
  });

  it('nor is its search told of one under way that it does not touch, however long that stands', () => {
    const match = water();
    match.addPlayer(1, Faction.Pelagia);
    work(match, THEIRS, StructureKind.Bastion, [3000, 3780]);
    const theirs = hull(match, THEIRS, [UnitKind.Harvester, 3000, 3500]);
    match.orderHarvest(1, theirs, spawnResourceNode(match.world, 3000, 3780));
    advance(match, 10);
    const eid = hull(match, OWN, [UnitKind.Cruiser, 2200, 3000]);
    match.orderMove(0, eid, 3900, 3000);
    advance(match, 1);
    const moving: number[] = [];
    inWayAbout(match.world, eid, 2000, [], [], moving, []);
    assert.ok(MoveOrder.active[theirs], 'the premise: theirs is under way');
    assert.deepEqual(moving, []);
  });

  /**
   * A Cruiser sent through a wall, in whose near gap something of an enemy's stands, and a ship of
   * theirs in the far one.
   */
  function wallOfTwoGaps(stands: 'a ship' | 'a building') {
    const match = water((terrain) => terrain.fillGround(2500, 0, 1000, 2250, { floorM: 100 }));
    for (const y of [2590, 2880, 3350, 3640]) {
      work(match, OWN, StructureKind.Refinery, [3000, y]);
    }
    const near =
      stands === 'a ship'
        ? hull(match, THEIRS, [UnitKind.Freighter, 3000, 3115])
        : work(match, THEIRS, StructureKind.SentinelTurret, [3000, 3115]);
    hull(match, THEIRS, [UnitKind.Freighter, 3000, 2350]);
    const eid = hull(match, OWN, [UnitKind.Cruiser, 2300, 3080]);
    match.orderMove(0, eid, 4200, 3080);
    return { match, near, eid };
  }

  for (const stands of ['a ship', 'a building'] as const) {
    it(`nor that ${stands} of an enemy’s which it ran into is gone, before it is back there`, () => {
      // Stopped at the far gap as well, it goes all the way round, and not back to the near one.
      function turnBack(goes: boolean): Place[] {
        const { match, near, eid } = wallOfTwoGaps(stands);
        advance(match, 22);
        assert.ok(offM(eid, [3000, 3115]) > 300, 'the premise: it is on its way to the other');
        if (goes) Health.hp[near] = 0;
        return Array.from({ length: 60 * SIM.TICK_HZ }, () => {
          step(match);
          return placeOf(eid);
        });
      }
      const stays = turnBack(false);
      const bent = turnBack(true).findIndex((at, i) => `${at}` !== `${stays[i]!}`);
      assert.equal(bent, -1, `it turned back after ${(bent / SIM.TICK_HZ).toFixed(1)} s`);
      const farY = Math.max(...stays.map(([, y]) => y));
      assert.ok(farY > 3800, 'the premise: it goes all the way round');
    });
  }

  it('but there it knows that it is: lost beside it, that is no more in its way', () => {
    const { match, near, eid } = wallOfTwoGaps('a building');
    // Behind that gap it finds its own Bastion, and its way leads back out through it.
    work(match, OWN, StructureKind.Bastion, [3405, 3115]);
    until(match, () => match.world.paths.get(eid)?.metWorks.length === 1);
    Health.hp[near] = 0;
    until(match, () => offM(eid, [3405, 3115]) < 290);
    assert.ok(untilEnded(match, [eid], 150) < 150, 'still under way after 150 s');
    assert.ok(offM(eid, [4200, 3080]) < 10, `${offM(eid, [4200, 3080]).toFixed(0)} m short`);
  });

  it('but it goes on through the gap, where that building is lost beside it', () => {
    const { match, near, eid } = wallOfTwoGaps('a building');
    until(match, () => match.world.paths.get(eid)?.metWorks.length === 1);
    Health.hp[near] = 0;
    assert.ok(untilEnded(match, [eid], 40) < 40, 'still under way after 40 s');
    assert.ok(offM(eid, [4200, 3080]) < 10, `${offM(eid, [4200, 3080]).toFixed(0)} m short`);
  });

  it('but it goes round what it runs into: a building of an enemy’s', () => {
    const match = water();
    refineries(match, THEIRS, 40);
    const past = trip(match, [], OWN, [UnitKind.Cruiser, 2300, 3000], [4000, 3000]);
    assert.ok(past.shortM < 10, `${past.shortM.toFixed(0)} m short`);
  });

  it('and a wall of an enemy’s hulls, one after another, and moves none', () => {
    const lie = [-2, -1, 0, 1, 2].map((i) => [UnitKind.Cruiser, 3000, 3000 + 132 * i] as const);
    const past = trip(water(), lie, THEIRS, [UnitKind.Cruiser, 2500, 3000], [4000, 3000]);
    assert.ok(past.shortM < 10, `${past.shortM.toFixed(0)} m short`);
    assert.ok(past.movedM < 1, `it moved one ${past.movedM.toFixed(0)} m`);
    // Sent on to a turn that the next of them lies on, it went round and round that one.
    assert.ok(past.seconds < 65, `it took ${past.seconds.toFixed(0)} s`);
  });
});

describe('on a place that others lie on, a move ends beside them (#2547)', () => {
  it('at the free water nearest it, on the side it came from, and moves none', () => {
    // Between them are gaps nearer the place than any water a hull can get to.
    const lie = [[3000, 3000] as const, ...ring([3000, 3000], 230, 7)];
    const cruisers = lie.map((at) => [UnitKind.Cruiser, ...at] as const);
    const past = trip(water(), cruisers, OWN, [UnitKind.Corvette, 1500, 2600], [3000, 3000]);
    assert.ok(past.ended && past.shortM < 330, `it ended ${past.shortM.toFixed(0)} m off`);
    assert.ok(past.movedM < 1, `it moved one ${past.movedM.toFixed(0)} m`);
    assert.ok(Position.x[past.eid]! < 3000, 'it went round to the far side of them');
  });

  for (const [kind, other, from] of [
    [UnitKind.Cruiser, UnitKind.Cruiser, [2000, 2000]],
    [UnitKind.LightScout, UnitKind.Bulwark, [1800, 2600]],
    [UnitKind.Corvette, UnitKind.Freighter, [3000, 1800]],
  ] as const) {
    it(`and where it comes up to it, and not half round it from there: ${UnitKind[kind]}`, () => {
      const past = trip(water(), [[other, 3000, 3000]], OWN, [kind, ...from], [3000, 3000]);
      const bearing = ([x, y]: Place): number => Math.atan2(y - 3000, x - 3000);
      const turned = Math.cos(bearing(placeOf(past.eid)) - bearing(from));
      assert.ok(past.ended && turned > 0.9, `it ended at ${placeOf(past.eid).map(Math.round)}`);
    });
  }

  for (const [whose, who] of [
    ['its own', OWN],
    ['an enemy’s', THEIRS],
  ] as const) {
    it(`but not before it has looked twice, as ${whose} there may be about to leave`, () => {
      const match = water();
      const other = hull(match, who, [UnitKind.Freighter, 3000, 3000]);
      const eid = hull(match, OWN, [UnitKind.Bulwark, 2400, 3000]);
      const touchM = unitRadiusM(UnitKind.Bulwark) + unitRadiusM(UnitKind.Freighter) + 1;
      match.orderMove(0, eid, 3000, 3000);
      until(match, () => offM(eid, placeOf(other)) < touchM);
      advance(match, 0.5);
      match.orderMove(who.slot, other, 3000, 6000);
      assert.ok(untilEnded(match, [eid], 60) < 60, 'still under way after 60 s');
      assert.ok(offM(eid, [3000, 3000]) < 10, `${offM(eid, [3000, 3000]).toFixed(0)} m short`);
    });
  }

  it('and stays where it is in the meantime: pressing on, it got in between them and pushed one', () => {
    // A fleet of five to the edge of a shelf, where three lie, past a Refinery.
    const match = water((terrain) => terrain.fillGround(0, 0, 4500, 9000, { floorM: 700 }));
    work(match, OWN, StructureKind.Refinery, [4090, 4705]);
    const lay = [
      [UnitKind.Bulwark, 4354, 4296, 670],
      [UnitKind.Bulwark, 4659, 4391, 1770],
      [UnitKind.LightScout, 4420, 4401, 670],
    ] as const;
    const lie = lay.map(([kind, x, y, depth]) => hull(match, OWN, [kind, x, y], depth));
    const from = [
      [4006, 4965],
      [4198, 5064],
      [3988, 5233],
      [3806, 5182],
      [4337, 4808],
    ] as const;
    const fleet = from.map((at) => hull(match, OWN, [UnitKind.Bulwark, ...at], 670));
    match.orderMoves(0, fleet, 4422, 4288, false, 700);
    assert.ok(untilEnded(match, fleet, 200) < 200, 'still under way after 200 s');
    const movedM = Math.max(...lie.map((eid, i) => offM(eid, [lay[i]![1], lay[i]![2]])));
    assert.ok(movedM < 2, `one was moved ${movedM.toFixed(0)} m`);
  });

  it('and right beside it, where the place is free but for some metres', () => {
    for (const to of [
      [3060, 3105],
      [3000, 3120],
      [3105, 3060],
    ] as const) {
      const lie = [[UnitKind.Cruiser, 3000, 3000]] as const;
      const past = trip(water(), lie, OWN, [UnitKind.Cruiser, 1800, 3000], to);
      assert.ok(past.ended && past.shortM < 15, `${past.shortM.toFixed(0)} m off ${to}`);
    }
  });

  it('and round it, where the place is right behind it', () => {
    const lie = [[UnitKind.Cruiser, 3000, 3000]] as const;
    const past = trip(water(), lie, OWN, [UnitKind.Cruiser, 1800, 3000], [3120, 3000]);
    assert.ok(past.ended && past.shortM < 65, `${past.shortM.toFixed(0)} m off`);
  });

  it('by its way there and not as the crow flies, with a wall between', () => {
    // Sent there from its parked fleet, and so from where it does not see that place yet.
    const match = water((terrain) => terrain.fillGround(2750, 0, 250, 3500, SOLID));
    const fleet = ring([3400, 3000], 133, 6).map((at) => [UnitKind.Cruiser, ...at] as const);
    const lie: Hull[] = [[UnitKind.Cruiser, 2600, 3000], ...fleet];
    const past = trip(match, lie, OWN, [UnitKind.LightScout, 3400, 3000], [2600, 3000]);
    const [x, y] = placeOf(past.eid);
    assert.ok(past.ended && y > 3060, `it ended at ${x.toFixed(0)}, ${y.toFixed(0)}`);
  });

  it('and stays there till it is told so: it made for its place again and again for good', () => {
    // Stopped over ground that is not its place's, it may not end there, and was sent back.
    const match = onMap('kelp-labyrinth');
    hull(match, OWN, [UnitKind.Cruiser, 5888, 6502], 1770);
    hull(match, OWN, [UnitKind.Bulwark, 5756, 6553], 1770);
    const eid = hull(match, OWN, [UnitKind.LightScout, 5814, 5921], 1770);
    Health.hp[eid] = Health.max[eid] = 1e9;
    match.orderMove(0, eid, 5814, 6521, false, 1800);
    assert.equal(DepthOrder.follow[eid], 1, 'the premise: it follows the floor');
    assert.ok(untilEnded(match, [eid], 60) < 60, 'still under way after 60 s');
    const { terrain } = match.world;
    assert.equal(terrain.floorAt(...placeOf(eid)), terrain.floorAt(5814, 6521));
  });

  for (const [kind, from, lie, to] of [
    [
      UnitKind.Corvette,
      [
        [7989, 985],
        [7863, 1015],
        [7860, 1103],
      ],
      [
        [UnitKind.Bulwark, 7724, 2172],
        [UnitKind.Cruiser, 7861, 2256],
        [UnitKind.Cruiser, 7761, 2383],
      ],
      [7837, 2267],
    ],
    [
      UnitKind.Freighter,
      [
        [7357, 6075],
        [7350, 6316],
        [7146, 6344],
        [7565, 6094],
      ],
      [[UnitKind.Freighter, 6436, 4572]],
      [6388, 4488],
    ],
  ] as const) {
    it(`and so do those of a fleet, which moves none either: ${from.length} ${UnitKind[kind]}s`, () => {
      const match = water();
      const parked = lie.map((it) => hull(match, OWN, it));
      const lay = parked.map(placeOf);
      const fleet = from.map((at) => hull(match, OWN, [kind, ...at]));
      match.orderMoves(0, fleet, to[0], to[1]);
      assert.ok(untilEnded(match, fleet, 150) < 150, 'one is still under way after 150 s');
      const farM = Math.max(...fleet.map((eid) => offM(eid, to)));
      assert.ok(farM < 300, `one ended ${farM.toFixed(0)} m off`);
      const movedM = Math.max(...parked.map((eid, i) => offM(eid, lay[i]!)));
      assert.ok(movedM < 1, `it moved one ${movedM.toFixed(0)} m`);
    });
  }

  it('and without sliding all round the one that lies there first', () => {
    const lie: Hull[] = [[UnitKind.Cruiser, 3000, 3000]];
    const past = trip(water(), lie, OWN, [UnitKind.Cruiser, 2000, 3000], [3020, 3020]);
    assert.ok(past.ended && past.shortM < 200, `it ended ${past.shortM.toFixed(0)} m off`);
    assert.ok(past.seconds < 30, `it took ${past.seconds.toFixed(0)} s`);
  });

  it('and as near as there is room, which it sees from there', () => {
    // It ended in the first water about as near that it had come to, 94 m off.
    const lie: Hull[] = [[UnitKind.Harvester, 3063, 3087]];
    const past = trip(water(), lie, OWN, [UnitKind.Harvester, 3344, 2348], [3083, 3026]);
    assert.ok(past.ended && past.shortM < 30, `it ended ${past.shortM.toFixed(0)} m off`);
    assert.ok(past.movedM < 1, `it moved one ${past.movedM.toFixed(0)} m`);
  });

  it('and two that were sent there together end side by side, and go round each other no more', () => {
    const match = water();
    const pair = [3176, 3316].map((x) => hull(match, OWN, [UnitKind.Harvester, x, 3846]));
    match.orderMoves(0, pair, 3171, 3203);
    const seconds = untilEnded(match, pair, 60);
    assert.ok(seconds < 25, `it took ${seconds.toFixed(0)} s`);
  });

  it('and not once it has been right round it, to see whether it is free from there', () => {
    const match = water((terrain) => {
      for (const x of [1500, 1750]) terrain.fillGround(x, 2000, 250, 250, { floorM: 100 });
    });
    for (const at of [
      [1167, 1806],
      [1386, 2198],
    ] as const) {
      work(match, OWN, StructureKind.Refinery, at);
    }
    const fleet = (
      [
        [1394, 932],
        [1188, 1082],
        [1381, 1325],
        [1453, 1205],
      ] as const
    ).map((at) => hull(match, OWN, [UnitKind.Cruiser, ...at]));
    match.orderMoves(0, fleet, 1476, 2080);
    const seconds = untilEnded(match, fleet, 120);
    assert.ok(seconds < 50, `the last ended after ${seconds.toFixed(0)} s`);
  });

  it('and not at the far side of them for the last few metres', () => {
    // It went round the two of them to lie 4 m nearer its place, 18 s later.
    const lie: Hull[] = [
      [UnitKind.Tender, 4501, 6070],
      [UnitKind.Tender, 4554, 6180],
    ];
    const past = trip(water(), lie, OWN, [UnitKind.Bulwark, 2240, 6331], [4534, 6132]);
    assert.ok(past.ended && past.shortM < 130, `it ended ${past.shortM.toFixed(0)} m off`);
    assert.ok(past.seconds < 80, `it took ${past.seconds.toFixed(0)} s`);
  });

  it('and beside a building too, at whose edge the place is', () => {
    // Told that its place was in the building, it pushed the one that lay there 74 m along it.
    const match = water();
    work(match, OWN, StructureKind.Refinery, [4500, 4500]);
    const lie: Hull[] = [[UnitKind.Corvette, 4685, 4500]];
    const past = trip(match, lie, OWN, [UnitKind.Corvette, 5800, 4500], [4584, 4500]);
    assert.ok(past.ended && past.movedM < 1, `it moved one ${past.movedM.toFixed(0)} m`);
  });

  it('but on a place at a building’s edge that is free, past one that is parked by it', () => {
    const match = water();
    work(match, OWN, StructureKind.Bastion, [5334, 3787]);
    const lie: Hull[] = [[UnitKind.Cruiser, 5620, 3824]];
    const past = trip(match, lie, OWN, [UnitKind.Corvette, 5996, 2786], [5555.2, 3928.4]);
    assert.ok(past.shortM < 10, `${past.shortM.toFixed(0)} m short`);
    assert.ok(past.movedM < 1, `it moved one ${past.movedM.toFixed(0)} m`);
  });

  it('on its own side of one that fills a channel, though the water beyond is a little nearer', () => {
    const match = water((terrain) => {
      terrain.fillGround(0, 0, 3000, 9000, { floorM: 100 });
      terrain.fillGround(3250, 0, 5750, 9000, { floorM: 100 });
    });
    const lie: Hull[] = [[UnitKind.Cruiser, 3125, 3000]];
    const past = trip(match, lie, OWN, [UnitKind.Cruiser, 3125, 1800], [3125, 3010]);
    assert.ok(past.ended && past.shortM < 200, `it ended ${past.shortM.toFixed(0)} m off`);
    assert.ok(past.movedM < 1, `it moved one ${past.movedM.toFixed(0)} m`);
  });

  it('and in a fleet no farther off than its fleet lies packed, while there is room there', () => {
    // The last tender of the Radicals' column stopped behind the pair before it, 157 m off.
    const match = water();
    const column = (
      [
        [UnitKind.Cruiser, 2499, 3646],
        [UnitKind.Harvester, 2605, 3594],
        [UnitKind.Harvester, 2542, 3553],
        [UnitKind.Harvester, 2469, 3537],
      ] as const
    ).map((it) => hull(match, OWN, it));
    match.orderMoves(0, column, 2500, 3900);
    assert.ok(untilEnded(match, column, 60) < 60, 'one is still under way after 60 s');
    const areaM2 = unitRadiusM(UnitKind.Cruiser) ** 2 + 3 * unitRadiusM(UnitKind.Harvester) ** 2;
    const packedM = Math.sqrt(areaM2 / MOVEMENT.CROWD_PACKED);
    const farM = Math.max(...column.map((eid) => offM(eid, [2500, 3900])));
    assert.ok(
      farM <= packedM,
      `${farM.toFixed(0)} m off, and packed it is ${packedM.toFixed(0)} m`
    );
  });

  for (const [what, from, toldM] of [
    [
      'and given room where it is shut in on the shelf above, to come down beside the others',
      [
        [1850, 300],
        [2000, 250],
        [2150, 300],
      ],
    ],
    [
      'and by the way round, where there is one, rather than stay on that shelf',
      [
        [1800, 300],
        [1900, 300],
        [2000, 300],
      ],
    ],
    [
      'and so where they are told a depth that the shelf has no room for',
      [
        [1800, 300],
        [1900, 300],
        [2000, 300],
      ],
      1500,
    ],
  ] as const) {
    it(what, () => {
      // Three haulers down to a place right below the shelf's edge, in a corner of rock.
      const match = water((terrain) => {
        terrain.fillGround(0, 0, 9000, 500, { floorM: 1100 });
        terrain.fillGround(1500, 0, 1000, 500, { floorM: 900 });
        terrain.fillGround(0, 500, 1250, 8500, SOLID);
      });
      const sent = from.map(([x, y]) => hull(match, OWN, [UnitKind.Harvester, x, y], 870));
      match.orderMoves(0, sent, 1320, 520, false, toldM ?? 1800, toldM !== undefined);
      assert.ok(untilEnded(match, sent, 60) < 60, 'still under way after a minute');
      assert.deepEqual(
        sent.filter((eid) => Position.y[eid]! < 500).map(placeOf),
        [],
        'over the shelf'
      );
    });
  }

  it('and by a way out over the deep, on which it sinks no deeper than it set out', () => {
    // The last of five had come up onto the shelf. It sank on its way round, and the shelf was shut.
    const match = water((terrain) => {
      terrain.fillGround(0, 0, 4500, 9000, { floorM: 700 });
      terrain.fillGround(4500, 5000, 250, 250, { floorM: 700 });
    });
    work(match, OWN, StructureKind.Slipway, [3840, 4440]);
    work(match, OWN, StructureKind.Foundry, [4600, 4840]);
    hull(match, OWN, [UnitKind.Freighter, 4160, 4560], 670);
    const sent = [
      [4900, 3300],
      [5060, 3460],
      [4950, 3400],
      [5140, 3560],
      [5240, 3700],
    ].map(([x, y]) => hull(match, OWN, [UnitKind.Harvester, x!, y!], 1770));
    match.orderMoves(0, sent, 4360, 4700, false, 700);
    assert.ok(untilEnded(match, sent, 250) < 250, 'still under way after 250 s');
    assert.deepEqual(
      sent.filter((eid) => match.world.terrain.floorAt(...placeOf(eid)) !== 700).map(placeOf),
      [],
      'over the deep'
    );
  });

  it('nor round a building on a level route to a deeper place, though it goes down to that', () => {
    // It sank to the ground beside a shelf that its way round led over, and gave up at that.
    const match = water((terrain) => {
      terrain.fillGround(0, 0, 9000, 2250, { floorM: 1600 });
      terrain.fillGround(0, 2250, 9000, 6750, { floorM: 1750 });
      terrain.fillGround(4750, 1500, 500, 500, { floorM: 1500 });
      terrain.fillGround(4500, 1250, 250, 500, { floorM: 1450 });
    });
    work(match, OWN, StructureKind.Bastion, [4486, 1977]);
    hull(match, OWN, [UnitKind.Furnace, 4494, 1619]);
    const eid = hull(match, OWN, [UnitKind.Dredge, 4610, 1701], 1400);
    match.orderMove(0, eid, 3816, 2630, false, 1750);
    assert.ok(untilEnded(match, [eid], 100) < 100, 'still under way after 100 s');
    assert.ok(offM(eid, [3816, 2630]) < 10, `${offM(eid, [3816, 2630]).toFixed(0)} m short`);
    advance(match, 20);
    assert.equal(Position.depth[eid], 1720);
  });

  it('and the last of a fleet, shut in where that lies packed, pushes the first off it no more', () => {
    const match = water((terrain) => terrain.fillGround(0, 0, 4500, 9000, { floorM: 700 }));
    const fleet = (
      [
        [5390, 4960],
        [5180, 5070],
        [5520, 4990],
        [5000, 5310],
        [5250, 5170],
        [5460, 4880],
        [5430, 4780],
      ] as const
    ).map(([x, y]) => hull(match, OWN, [UnitKind.Tender, x, y], 1770));
    match.orderMoves(0, fleet, 4500, 4500, false, 1800);
    assert.ok(untilEnded(match, fleet, 60) < 60, 'one is still under way after 60 s');
    const nearM = Math.min(...fleet.map((eid) => offM(eid, [4500, 4500])));
    assert.ok(nearM < 10, `none lies nearer than ${nearM.toFixed(0)} m`);
  });

  /** A fleet sent to where others are parked, until every move has ended: who was moved, and who lies where. */
  function gather(
    ground: (terrain: Terrain) => void,
    lie: readonly (readonly [...Hull, number, typeof OWN?])[],
    fleet: readonly (readonly [...Hull, number])[],
    to: Place
  ) {
    const match = water(ground);
    const floorM = match.world.terrain.floorAt(...to);
    const parked = lie.map(([kind, x, y, depth, whose = OWN]) => {
      return hull(match, whose, [kind, x, y], depth);
    });
    const sent = fleet.map(([kind, x, y, depth]) => hull(match, OWN, [kind, x, y], depth));
    match.orderMoves(0, sent, ...to, false, floorM);
    let first: number | undefined;
    while (sent.some((eid) => MoveOrder.active[eid])) {
      assert.ok(match.world.tick < 120 * SIM.TICK_HZ, 'one is still under way after two minutes');
      step(match);
      first ??= sent.find((eid) => !MoveOrder.active[eid] && offM(eid, to) < 10);
    }
    const movedM = parked.map((eid, i) => offM(eid, [lie[i]![1], lie[i]![2]]));
    const over = sent.filter((eid) => match.world.terrain.floorAt(...placeOf(eid)) !== floorM);
    return {
      firstM: first === undefined ? NaN : offM(first, to),
      movedM: Math.max(0, ...movedM),
      over: over.map((eid) => placeOf(eid).map(Math.round)),
    };
  }

  it('nor do the last of six, in a corner of rock where others are parked as well', () => {
    const { firstM } = gather(
      (terrain) => {
        terrain.fillGround(0, 0, 1500, 500, { floorM: 1100 });
        terrain.fillGround(1500, 0, 7500, 500, { floorM: 900 });
        terrain.fillGround(0, 500, 1250, 8500, SOLID);
        terrain.fillGround(0, 500, 500, 250, { floorM: 1100 });
        terrain.fillGround(0, 750, 250, 250, { floorM: 1100 });
      },
      [
        [UnitKind.Chorister, 1445, 655, 1400],
        [UnitKind.Chorister, 1579, 725, 1038],
        [UnitKind.Spinner, 1487, 740, 758],
        [UnitKind.Bower, 1154, 419, 1070],
      ],
      [
        [UnitKind.LightScout, 198, 883, 1070],
        [UnitKind.LightScout, 125, 990, 1070],
        [UnitKind.LightScout, 207, 982, 1070],
        [UnitKind.LightScout, 112, 896, 1070],
        [UnitKind.LightScout, 134, 833, 1070],
        [UnitKind.LightScout, 101, 744, 1070],
      ],
      [1544, 564]
    );
    assert.ok(firstM < 10, `the first lies ${firstM.toFixed(0)} m off`);
  });

  it('but let in where it would lie over other ground than its place', () => {
    const { over } = gather(
      (terrain) => {
        terrain.fillGround(0, 0, 9000, 1000, { floorM: 1500 });
        terrain.fillGround(0, 1000, 9000, 1000, { floorM: 2200 });
        terrain.fillGround(0, 2000, 9000, 7000, { floorM: 2600 });
      },
      [
        [UnitKind.Caisson, 3777, 1690, 1400],
        [UnitKind.Thurible, 3937, 1950, 822],
        [UnitKind.Broadside, 3860, 1495, 1400],
        [UnitKind.Spinner, 3575, 955, 1400],
        [UnitKind.AbyssalSubmersible, 3996, 1784, 807],
        [UnitKind.Bower, 4124, 1920, 1400, THEIRS],
      ],
      [
        [UnitKind.Harvester, 3302, 364, 1400],
        [UnitKind.Harvester, 3301, 489, 1400],
      ],
      [4036, 2013]
    );
    assert.deepEqual(over, [], 'it ended over the shallower ground beside');
  });

  it('nor does one that waits to look again press on, and push a parked one in its passage', () => {
    const { movedM } = gather(
      (terrain) => {
        terrain.fillGround(0, 0, 9000, 4250, SOLID);
        terrain.fillGround(1250, 0, 500, 4250, { floorM: 1700 });
        terrain.fillGround(0, 4250, 2250, 500, { floorM: 1650 });
        terrain.fillGround(2250, 4250, 6750, 500, { floorM: 1450 });
        terrain.fillGround(0, 4750, 9000, 4250, { floorM: 1450 });
      },
      [
        [UnitKind.Clarion, 1347, 3648, 283],
        [UnitKind.Thurible, 1541, 3707, 1400],
      ],
      [
        [UnitKind.Precentor, 2147, 4388, 1079],
        [UnitKind.Precentor, 2261, 4389, 1400],
        [UnitKind.Precentor, 2097, 4301, 882],
        [UnitKind.Precentor, 2179, 4524, 1400],
        [UnitKind.Precentor, 2011, 4411, 1400],
        [UnitKind.Precentor, 2277, 4531, 1366],
        [UnitKind.Precentor, 2144, 4457, 1400],
        [UnitKind.Precentor, 2161, 4282, 720],
        [UnitKind.Precentor, 2252, 4261, 1400],
      ],
      [1267, 3643]
    );
    assert.ok(movedM < 1, `it was moved ${movedM.toFixed(0)} m`);
  });

  it('nor does it push one aside to come in there from beside its fleet, which fills a channel', () => {
    const { movedM } = gather(
      (terrain) => {
        terrain.fillGround(0, 0, 9000, 4250, SOLID);
        terrain.fillGround(1250, 0, 500, 4250, { floorM: 1700 });
        terrain.fillGround(1000, 1750, 250, 250, { floorM: 1700 });
        terrain.fillGround(0, 4250, 9000, 4750, { floorM: 1650 });
      },
      [[UnitKind.Tocsin, 1674, 1863, 1400, THEIRS]],
      [
        [UnitKind.Antiphon, 905, 4543, 1311],
        [UnitKind.Antiphon, 827, 4449, 986],
        [UnitKind.Antiphon, 1013, 4502, 1337],
        [UnitKind.Antiphon, 914, 4718, 560],
        [UnitKind.Antiphon, 1060, 4615, 976],
        [UnitKind.Antiphon, 771, 4664, 1116],
        [UnitKind.Antiphon, 746, 4540, 1400],
        [UnitKind.Antiphon, 1094, 4335, 1400],
      ],
      [1439, 1640]
    );
    assert.ok(movedM < 1, `it was moved ${movedM.toFixed(0)} m`);
  });

  it('nor one of its fleet that has got there since it began to press for the place', () => {
    const match = water((terrain) => {
      terrain.fillGround(0, 0, 9000, 9000, { floorM: 1100 });
      terrain.fillGround(0, 1500, 9000, 500, { floorM: 1300 });
      terrain.fillGround(250, 2000, 9000, 7000, { floorM: 1350 });
    });
    work(match, OWN, StructureKind.SoundingSpire, [135, 1900]);
    for (const it of [
      [UnitKind.Herald, 110, 1692],
      [UnitKind.Dredge, 235, 1544],
      [UnitKind.Verger, 380, 1682],
      [UnitKind.Spinner, 282, 1752],
    ] as const) {
      hull(match, OWN, it, 1270);
    }
    const last = hull(match, OWN, [UnitKind.Corvette, 733, 2293], 1035);
    const first = hull(match, OWN, [UnitKind.Corvette, 599, 2254], 1320);
    match.orderMoves(0, [last, first], 130, 1527, false, 1300);
    assert.ok(untilEnded(match, [first], 30) < 30, 'the first is under way after 30 s');
    assert.ok(MoveOrder.active[last] && offM(first, [130, 1527]) < 10, 'the premise: it is there');
    assert.ok(untilEnded(match, [last], 30) < 30, 'the last is under way 30 s after');
    assert.ok(offM(first, [130, 1527]) < 10, `it is ${offM(first, [130, 1527]).toFixed(0)} m off`);
  });

  it('nor does that go round a maze to come in among its fleet on the other side of it', () => {
    // Five kilometres, to lie 90 m nearer the place than it did.
    const match = onMap('kelp-labyrinth');
    const fleet = (
      [
        [2003, 4173],
        [1850, 4205],
        [2083, 4309],
        [2115, 4033],
        [1844, 3997],
        [1849, 4428],
        [2285, 4377],
        [2241, 4169],
        [2146, 3875],
        [2319, 3872],
        [1684, 3990],
      ] as const
    ).map(([x, y]) => hull(match, OWN, [UnitKind.Bulwark, x, y], 1770));
    match.orderMoves(0, fleet, 2622, 4067, false, 1800);
    assert.ok(untilEnded(match, fleet, 100) < 100, 'one is still under way after 100 s');
  });

  it('but on the place itself, once an enemy’s ship that it ran into there has left it', () => {
    // At the edge of a shelf, so that it has some way to go to water beside it over the same.
    const match = water((terrain) => terrain.fillGround(5000, 0, 4000, 9000, { floorM: 700 }));
    const foe = hull(match, THEIRS, [UnitKind.Freighter, 5050, 5000], 670);
    const eid = hull(match, OWN, [UnitKind.Bulwark, 3800, 5000], 670);
    match.orderMove(0, eid, 5050, 5000, false, 700);
    until(match, () => match.world.paths.get(eid)?.endsBeside === true);
    match.orderMove(1, foe, 7000, 5000, false, 700);
    assert.ok(untilEnded(match, [eid], 60) < 60, 'still under way after 60 s');
    assert.ok(offM(eid, [5050, 5000]) < 10, `${offM(eid, [5050, 5000]).toFixed(0)} m short`);
  });

  for (const [mapId, lie, mover, to] of [
    // At the edge of a shelf at 700 m, from another across 1,100 m of deeper water.
    [null, [[UnitKind.Bulwark, 3050, 3010]], [UnitKind.Cruiser, 1200, 3000], [3040, 3000]],
    // It left the water it had chosen before it had asked there, and went over the deep again.
    [null, [[UnitKind.Cruiser, 3283, 2969]], [UnitKind.Harvester, 2524, 2351], [3259, 2948]],
    [
      'abyssal-rift-corridor',
      [
        [UnitKind.Bulwark, 7571, 3969],
        [UnitKind.Harvester, 7758, 4059],
        [UnitKind.Corvette, 7667, 4110],
      ],
      [UnitKind.Freighter, 7412, 2804],
      [7685, 4014],
    ],
  ] as const) {
    it(`over its place's own ground, where it follows the floor: ${mapId ?? 'a shelf'}`, () => {
      const match = mapId
        ? onMap(mapId)
        : water((terrain) => {
            terrain.fillGround(0, 0, 1500, 9000, { floorM: 700 });
            terrain.fillGround(3000, 0, 6000, 9000, { floorM: 700 });
          });
      const floorAt = ([x, y]: Place): number => match.world.terrain.floorAt(x, y);
      const parked = lie.map((it) => hull(match, OWN, it, floorAt([it[1], it[2]]) - 30));
      const eid = hull(match, OWN, mover, floorAt([mover[1], mover[2]]) - 30);
      match.orderMove(0, eid, to[0], to[1], false, floorAt(to));
      assert.ok(untilEnded(match, [eid], 120) < 120, 'still under way after 120 s');
      assert.equal(floorAt(placeOf(eid)), floorAt(to));
      const movedM = Math.max(...parked.map((it, i) => offM(it, [lie[i]![1], lie[i]![2]])));
      assert.ok(movedM < 1, `it moved one ${movedM.toFixed(0)} m`);
    });
  }

  it('as deep as it was told, and not over the shelf beside', () => {
    const match = water((terrain) => terrain.fillGround(0, 0, 3000, 9000, { floorM: 700 }));
    hull(match, OWN, [UnitKind.Cruiser, 3040, 3000]);
    const eid = hull(match, OWN, [UnitKind.Cruiser, 2200, 3000]);
    match.orderMove(0, eid, 3040, 3000, false, 1050);
    advance(match, 90);
    assert.equal(MoveOrder.active[eid], 0);
    assert.equal(Position.depth[eid], 1050);
  });

  it('and as deep on the crater, once it has gone round one on its way there', () => {
    // Its way was straight as it climbed, and its route owed it the depth that it set out at.
    const match = new Match(FREE_WATER_SLICE, { fauna: false, seed: 3 });
    hull(match, OWN, [UnitKind.Freighter, 3010, 1600], 1500);
    const eid = hull(match, OWN, [UnitKind.Cruiser, 1250, 2519], 1500);
    match.orderMove(0, eid, 3184, 1440, false, 1350);
    advance(match, 100);
    assert.equal(MoveOrder.active[eid], 0);
    assert.equal(Position.depth[eid], 1350);
  });

  it('but not for one under way that is over it just then: that sails on', () => {
    const match = water((terrain) => {
      terrain.fillGround(1500, 0, 2000, 9000, SOLID);
      terrain.fillGround(1500, 3000, 2000, 250, { floorM: 1800 });
    });
    const eid = hull(match, OWN, [UnitKind.Bulwark, 1000, 3125]);
    const comes = hull(match, OWN, [UnitKind.Bulwark, 4200, 3125]);
    match.orderMove(0, eid, 2600, 3125);
    match.orderMove(0, comes, 400, 3125);
    until(match, () => (match.world.paths.get(eid)?.tries ?? 0) > 0);
    assert.ok(offM(comes, [2600, 3125]) < 160, 'the premise: it stands before one on its place');
    assert.ok(untilEnded(match, [eid], 60) < 60, 'still under way after a minute');
    assert.ok(offM(eid, [2600, 3125]) < 10, `${offM(eid, [2600, 3125]).toFixed(0)} m short`);
  });

  it('and at once, with its climb still to finish', () => {
    const match = water();
    hull(match, OWN, [UnitKind.Cruiser, 3000, 3000]);
    const eid = hull(match, OWN, [UnitKind.Corvette, 2000, 3000], 1700);
    match.orderMove(0, eid, 3000, 3000, false, 300);
    assert.ok(untilEnded(match, [eid], 30) < 30, 'still under way after 30 s');
    assert.ok(Position.depth[eid]! > 1000, 'the premise: it climbs still');
    advance(match, 90);
    assert.equal(Position.depth[eid], 300);
  });

  // On volumetric ground two hulls far enough apart in depth are not in each other's way.
  it('but on the place itself, once its dive has taken it under the one that lies there', () => {
    const match = new Match(FREE_WATER_SLICE, { fauna: false, seed: 3 });
    hull(match, OWN, [UnitKind.Cruiser, 1749, 1545]);
    const eid = hull(match, OWN, [UnitKind.Bulwark, 912, 52]);
    match.orderMove(0, eid, 1790, 1507, false, 1200);
    advance(match, 120);
    assert.equal(MoveOrder.active[eid], 0);
    assert.equal(Position.depth[eid], 1200);
    assert.ok(offM(eid, [1790, 1507]) < 10, `${offM(eid, [1790, 1507]).toFixed(0)} m short`);
  });

  it('and so for the first of a fleet that dives', () => {
    const match = new Match(FREE_WATER_SLICE, { fauna: false, seed: 3 });
    hull(match, OWN, [UnitKind.Cruiser, 1790, 1507]);
    const sent = [2300, 2470].map((x) => hull(match, OWN, [UnitKind.Tender, x, 1000]));
    match.orderMoves(0, sent, 1790, 1507, false, 1200);
    advance(match, 60);
    const nearM = Math.min(...sent.map((eid) => offM(eid, [1790, 1507])));
    assert.ok(nearM < 10, `the nearest is ${nearM.toFixed(0)} m short`);
    assert.ok(sent.every((eid) => !MoveOrder.active[eid] && Position.depth[eid] === 1200));
  });

  it('or with a climb still to come that takes it over them', () => {
    const match = new Match(FREE_WATER_SLICE, { fauna: false, seed: 3 });
    for (const it of [
      [UnitKind.Harvester, 3204, 1275],
      [UnitKind.Freighter, 3182, 1555],
      [UnitKind.Harvester, 2998, 1538],
    ] as const) {
      hull(match, OWN, it, 1500);
    }
    const eid = hull(match, OWN, [UnitKind.Tender, 2194, 2135], 1500);
    match.orderMove(0, eid, 3144, 1262, false, 900);
    assert.ok(untilEnded(match, [eid], 100) < 100, 'still under way after 100 s');
    assert.ok(offM(eid, [3144, 1262]) < 10, `${offM(eid, [3144, 1262]).toFixed(0)} m short`);
  });

  for (const [from, to] of [
    [
      [
        [2242, 637],
        [2465, 649],
      ],
      [3020, 520],
    ],
    [
      [
        [2240, 600],
        [2460, 600],
      ],
      [3030, 520],
    ],
  ] as const) {
    it(`and soon at the edge of a shelf, though it goes up and down there: ${to}`, () => {
      // Each metre of that counted as a dive which might yet take it under the one on its place.
      const match = new Match(FREE_WATER_SLICE, { fauna: false, seed: 3 });
      const kinds = [UnitKind.Bulwark, UnitKind.Freighter] as const;
      const pair = from.map((at, i) => hull(match, OWN, [kinds[i]!, ...at], 370));
      match.orderMoves(0, pair, to[0], to[1], false, 600);
      const seconds = untilEnded(match, pair, 100);
      assert.ok(seconds < 40, `it took ${seconds.toFixed(0)} s`);
    });
  }

  it('and over other ground than that, where all of it is deeper than a ship can go', () => {
    // Over 3,200 m and over 4,100 m it lies at 3,000. Told apart, they left it 258 m off.
    const match = water((terrain) => {
      terrain.fillGround(0, 0, 9000, 9000, { floorM: 3200 });
      terrain.fillGround(4500, 4500, 500, 500, { floorM: 4100 });
    });
    const at: Hull[] = [
      [UnitKind.Bulwark, 4562, 4627],
      [UnitKind.Cruiser, 4735, 4579],
      [UnitKind.Corvette, 4708, 4706],
      [UnitKind.Bulwark, 4161, 3736],
    ];
    const hulls = at.map((it) => hull(match, OWN, it, 3000));
    for (const eid of hulls) Pressure.bonus[eid] = 3;
    const eid = hulls[3]!;
    match.orderMove(0, eid, 4632, 4618, false, 3000);
    assert.equal(DepthOrder.follow[eid], 1, 'the premise: it follows the floor');
    assert.ok(untilEnded(match, [eid], 100) < 100, 'still under way after 100 s');
    const shortM = offM(eid, [4632, 4618]);
    assert.ok(shortM < 140, `it ended ${shortM.toFixed(0)} m off`);
  });

  it('and not at a turn of its route that one lies on, where it has a sill to climb', () => {
    const match = water((terrain) => {
      terrain.fillGround(3000, 0, 500, 9000, SOLID);
      terrain.fillGround(3000, 3000, 500, 250, { floorM: 900 });
    });
    hull(match, OWN, [UnitKind.Freighter, 2895, 3125], 1770);
    const eid = hull(match, OWN, [UnitKind.Freighter, 2000, 3125], 1770);
    match.orderMove(0, eid, 5000, 3125, false, 1800);
    assert.ok(untilEnded(match, [eid], 260) < 260, 'still under way after 260 s');
    assert.ok(offM(eid, [5000, 3125]) < 10, `${offM(eid, [5000, 3125]).toFixed(0)} m short`);
  });

  for (const [way, lie, mover, to] of [
    [
      'under',
      [
        [UnitKind.LightScout, 3376, 6840],
        [UnitKind.LightScout, 3452, 6760],
        [UnitKind.Harvester, 3317, 6924],
        [UnitKind.Cruiser, 3328, 6624],
        [UnitKind.Corvette, 3395, 6712],
        [UnitKind.LightScout, 3230, 6680],
        [UnitKind.Cruiser, 3220, 6821],
      ],
      [UnitKind.Cruiser, 4900, 7660],
      [3341, 6780, 1200],
    ],
    [
      'over',
      [
        [UnitKind.Corvette, 2639, 4830],
        [UnitKind.LightScout, 2768, 4902],
        [UnitKind.Harvester, 2652, 4944],
        [UnitKind.Corvette, 2781, 4809],
      ],
      [UnitKind.Freighter, 4916, 5157],
      [2720, 4880, 450],
    ],
  ] as const) {
    it(`and there too, ${way} those that lie about it 300 m or more off in depth`, () => {
      for (const whose of [OWN, THEIRS]) {
        const match = onMap('kelp-labyrinth');
        for (const it of lie) hull(match, whose, it, 900);
        const eid = hull(match, OWN, mover, 900);
        const [x, y, depthM] = to;
        match.orderMove(0, eid, x, y, false, depthM);
        assert.ok(untilEnded(match, [eid], 150) < 150, 'still under way after 150 s');
        assert.ok(offM(eid, [x, y]) < 10, `${offM(eid, [x, y]).toFixed(0)} m short`);
      }
    });
  }
});

describe('a climb or a dive goes on past a building on its way (#2547)', () => {
  const { Bastion, BioReactor, Foundry, Refinery, Slipway } = StructureKind;
  // On a shipped map, or up to a shelf in the east at 700 m, some cells of whose edge are otherwise.
  for (const [what, where, works, mover, to, limitS] of [
    [
      'that it slides to and fro beside, and never stands',
      'abyssal-rift-corridor',
      [[Slipway, 3900, 2130]],
      [UnitKind.Cruiser, 2800, 2300],
      [3500, 2400],
      200,
    ],
    [
      'that stands at the foot of the wall it has to climb',
      'abyssal-rift-corridor',
      [[Slipway, 744, 1601]],
      [UnitKind.Tender, 1528, 1616],
      [662, 1800],
      130,
    ],
    [
      'that shuts the turn at which it climbs, from the water nearest that',
      'ventfront-divide',
      [[Foundry, 3100, 3850]],
      [UnitKind.Bulwark, 3100, 5200],
      [2800, 3500],
      250,
    ],
    [
      'and from that water at once, and not by another way to the same turn',
      'ventfront-divide',
      [
        [Slipway, 5900, 950],
        [Slipway, 6300, 700],
      ],
      [UnitKind.Freighter, 5800, 2600],
      [6300, 1000],
      300,
    ],
    [
      'or from its own place by the building, where that is nearer still',
      'abyssal-rift-corridor',
      [
        [Refinery, 6800, 3500],
        [Slipway, 6950, 3085],
      ],
      [UnitKind.Freighter, 5900, 2400],
      [6600, 3200],
      215,
    ],
    [
      'at once, though its route has other turns before that one',
      [
        [4250, 3750, 700],
        [4250, 4000, 700],
        [4500, 4250, 1800],
        [4250, 4500, 700],
      ],
      [
        [Bastion, 4100, 4200],
        [Slipway, 4300, 4600],
      ],
      [UnitKind.Cruiser, 3800, 5000],
      [4900, 3800],
      150,
    ],
    [
      'or from where it is, with no such water within 500 m of the turn',
      [
        [4250, 3500, 700],
        [4500, 4000, 1800],
      ],
      [
        [Bastion, 4100, 4350],
        [Refinery, 4300, 4800],
        [Slipway, 4300, 4000],
      ],
      [UnitKind.Bulwark, 3100, 4800],
      [5100, 4200],
      250,
    ],
    [
      'at its last turn too, from which it dives to its place',
      'kelp-labyrinth',
      [[Foundry, 5540, 2600]],
      [UnitKind.Corvette, 5940, 3220],
      [5740, 2680],
      60,
    ],
    [
      'and is not pushed onto the top of a wall before it is as deep as it goes on',
      'kelp-labyrinth',
      [[Bastion, 2825, 2625]],
      [UnitKind.Corvette, 3400, 1900],
      [2600, 2400],
      60,
    ],
    [
      'nor ends in the notch between two of them while it dives to where there is a way',
      'kelp-labyrinth',
      [
        [Foundry, 5495, 3990],
        [Refinery, 5775, 4240],
      ],
      [UnitKind.Cruiser, 5680, 4860],
      [5800, 3910],
      150,
    ],
    [
      'and on a climb is pushed clear of one as ever, and not kept under it',
      'kelp-labyrinth',
      [
        [Slipway, 5847, 5573],
        [BioReactor, 5777, 5900],
      ],
      [UnitKind.LightScout, 5541, 5775],
      [5808, 5160],
      150,
    ],
    [
      'and then along the route it was on, which knows no buildings where it is searched again',
      'ventfront-divide',
      [[Slipway, 2850, 5280]],
      [UnitKind.Tender, 3200, 3700],
      [2600, 5100],
      210,
    ],
  ] as const) {
    it(what, () => {
      const match =
        typeof where === 'string'
          ? onMap(where)
          : water((terrain) => {
              terrain.fillGround(4500, 0, 4500, 9000, { floorM: 700 });
              for (const [x, y, floorM] of where) terrain.fillGround(x, y, 250, 250, { floorM });
            });
      const floorAt = ([x, y]: Place): number => match.world.terrain.floorAt(x, y);
      for (const [kind, x, y] of works) work(match, OWN, kind, [x, y]);
      const eid = hull(match, OWN, mover, Math.min(floorAt([mover[1], mover[2]]) - 30, 1770));
      match.orderMove(0, eid, to[0], to[1], false, floorAt(to));
      assert.ok(untilEnded(match, [eid], limitS) < limitS, `still under way after ${limitS} s`);
      assert.ok(offM(eid, to) < 10, `${offM(eid, to).toFixed(0)} m short`);
    });
  }

  it('or ends, where one hangs over it and holds it under the depth it has to climb to', () => {
    const match = onMap('kelp-labyrinth');
    work(match, OWN, Slipway, [2641, 5112]);
    work(match, OWN, Refinery, [2489, 5430]);
    const eid = hull(match, OWN, [UnitKind.Cruiser, 1370, 5679], 1770);
    match.orderMove(0, eid, 2387, 5063, false, 450);
    const seconds = untilEnded(match, [eid], 400);
    assert.ok(seconds > 300 && seconds < 400, `it ended after ${seconds.toFixed(0)} s`);
  });

  it('that covers the end of a route that stops short of its order, and not under the roof beside', () => {
    // At 1,770 m the shelf is rock to it. It has to climb first, as near by that end as it can.
    const match = water((terrain) => {
      terrain.fillGround(5000, 0, 4000, 9000, { floorM: 700 });
      terrain.fillGround(4750, 3250, 250, 500, { floorM: 1800, ceilingM: 900 });
    });
    work(match, OWN, Slipway, [4875, 3100]);
    const eid = hull(match, OWN, [UnitKind.Corvette, 3800, 3125], 1770);
    match.orderMove(0, eid, 5100, 3125, false, 300, 0, true);
    assert.ok(untilEnded(match, [eid], 150) < 150, 'still under way after 150 s');
    assert.ok(offM(eid, [5100, 3125]) < 10, `${offM(eid, [5100, 3125]).toFixed(0)} m short`);
  });

  it('nor gives up such a route for finding no way just now, since the next one may have one', () => {
    const match = water((terrain) => {
      terrain.fillGround(4000, 3750, 250, 250, SOLID);
      for (const [x, y] of [
        [3500, 3250],
        [3750, 4000],
        [4000, 4250],
        [4250, 4500],
        [4500, 3750],
        [4500, 4250],
        [4750, 4000],
      ]) {
        terrain.fillGround(x!, y!, 250, 250, { floorM: 700 });
      }
    });
    work(match, OWN, Refinery, [4500, 3850]);
    hull(match, THEIRS, [UnitKind.LightScout, 4280, 3780], 1770);
    const eid = hull(match, OWN, [UnitKind.LightScout, 4750, 4200], 1350);
    match.orderMove(0, eid, 3650, 3480);
    untilEnded(match, [eid], 30);
    assert.ok(offM(eid, [3650, 3480]) < 150, `${offM(eid, [3650, 3480]).toFixed(0)} m off`);
  });

  /** The crater, whose routes are searched again five times a second, with a building that hangs at 600 m. */
  function crater(whose: typeof OWN, kind: StructureKind, [x, y]: Place): Match {
    const match = new Match(FREE_WATER_SLICE, { fauna: false, seed: 3 });
    const { slot, faction } = whose;
    spawnStructure(match.world, { slot, faction, kind, x, y, prebuilt: true, depth: 600 });
    return match;
  }

  it('and on volumetric ground too it is not sent back to that turn in mid-climb', () => {
    const match = crater(OWN, Slipway, [3100, 2950]);
    const eid = hull(match, OWN, [UnitKind.Cruiser, 2750, 2300], 750);
    match.orderMove(0, eid, 2700, 3750, false, 350, 0, true);
    assert.ok(untilEnded(match, [eid], 150) < 150, 'still under way after 150 s');
    assert.ok(offM(eid, [2700, 3750]) < 10, `${offM(eid, [2700, 3750]).toFixed(0)} m short`);
  });

  it('but for an order that moves on it looks for a route at once, in mid-climb too', () => {
    const match = crater(OWN, Slipway, [3100, 2950]);
    const eid = hull(match, OWN, [UnitKind.Cruiser, 2750, 2300], 750);
    match.orderMove(0, eid, 2700, 3750, false, 350, 0, true);
    until(match, () => match.world.paths.get(eid)?.climbs === true);
    advance(match, 1);
    // As a chase does, whose target sails.
    [MoveOrder.x[eid], MoveOrder.y[eid]] = [2000, 2300];
    step(match);
    const agoS = (match.world.tick - match.world.paths.get(eid)!.tick) / SIM.TICK_HZ;
    assert.ok(agoS < 0.1, `its route is ${agoS.toFixed(1)} s old`);
  });

  it('nor begun kilometres early for one that comes against it in a corridor: it waits for that', () => {
    const match = water((terrain) => {
      terrain.fillGround(1500, 0, 2000, 9000, SOLID);
      terrain.fillGround(1500, 3000, 2000, 250, { floorM: 1800 });
      terrain.fillGround(5000, 0, 250, 9000, SOLID);
      terrain.fillGround(5000, 3000, 250, 250, { floorM: 900 });
    });
    const eid = hull(match, OWN, [UnitKind.Bulwark, 1000, 3125], 1770);
    const comes = hull(match, OWN, [UnitKind.Bulwark, 4200, 3125], 1770);
    match.orderMove(0, eid, 6500, 3125, false, 1800);
    match.orderMove(0, comes, 400, 3125);
    while (Position.x[eid]! < 3500) {
      assert.ok(match.world.tick < 150 * SIM.TICK_HZ, 'it is in the corridor still after 150 s');
      step(match);
      assert.ok(Position.depth[eid]! > 1700, `it climbs at ${placeOf(eid).map(Math.round)}`);
    }
    assert.ok(offM(comes, [400, 3125]) < 2000, 'the premise: the two have met');
  });

  it('nor held before the shelf it climbed for, as it sinks back from that by metres', () => {
    const match = crater(THEIRS, Refinery, [2821, 1526]);
    hull(match, OWN, [UnitKind.Corvette, 3050, 1400], 650);
    const sent = [
      [3150, 2100],
      [3050, 2300],
    ].map(([x, y]) => hull(match, OWN, [UnitKind.Cruiser, x!, y!], 650));
    match.orderMoves(0, sent, 2750, 1250);
    assert.ok(untilEnded(match, sent, 100) < 100, 'still under way after 100 s');
    for (const eid of sent) assert.ok(offM(eid, [2750, 1250]) < 140, `${placeOf(eid)}`);
  });
});

describe('a move ends whatever is in its way (#2547)', () => {
  /** A wall of rock with one gap in it, which a Refinery fills. */
  function shutGap(ground: { floorM: number }): Match {
    const match = water((terrain) => {
      terrain.fillGround(0, 0, 3500, 9000, ground);
      terrain.fillGround(3500, 0, 250, 9000, { floorM: 100 });
      terrain.fillGround(3500, 3000, 250, 250, { floorM: 1800 });
    });
    work(match, OWN, StructureKind.Refinery, [3625, 3125]);
    return match;
  }

  it('a building in the only gap of a wall, with the order far along behind it', () => {
    // It was sent to the water nearest its order, at the foot of the wall, and from there by
    // its route to the gap again: 19 km in four minutes.
    const match = shutGap({ floorM: 1800 });
    const eid = hull(match, OWN, [UnitKind.Corvette, 2700, 3125]);
    match.orderMove(0, eid, 4100, 4300);
    assert.ok(untilEnded(match, [eid], 60) < 60, 'still under way after 60 s');
    assert.ok(Math.abs(Position.y[eid]! - 3125) < 200, 'it did not end at the gap');
  });

  it('and where the ground there stops its dive, which the order waits to finish beyond', () => {
    const match = shutGap({ floorM: 900 });
    const eid = hull(match, OWN, [UnitKind.Corvette, 2700, 3125]);
    match.orderMove(0, eid, 4800, 3125, false, 1500);
    assert.ok(untilEnded(match, [eid], 60) < 60, 'still under way after 60 s');
    assert.equal(DepthOrder.active[eid], 1, 'the premise: it is not as deep as it was told');
  });

  it('or a roof its climb', () => {
    const match = onMap('kelp-labyrinth');
    hull(match, OWN, [UnitKind.Corvette, 439, 3172], 900);
    const eid = hull(match, OWN, [UnitKind.Freighter, 250, 1914], 900);
    match.orderMove(0, eid, 427, 3197, false, 450);
    assert.ok(untilEnded(match, [eid], 150) < 150, 'still under way after 150 s');
  });

  it('and whatever its searches find, five minutes past the time its way takes', () => {
    // Two that turned back for each other in a lane were shown a way each time, and never got by.
    const match = shutGap({ floorM: 1800 });
    match.world.detour.find = () => 'on';
    const eid = hull(match, OWN, [UnitKind.Corvette, 400, 3125]);
    match.orderMove(0, eid, 5000, 3125);
    const wayS = 4600 / statsFor(UnitKind.Corvette).speed;
    const pastS = untilEnded(match, [eid], 600) - 300 - wayS;
    assert.ok(pastS > 0 && pastS < 20, `it ended ${pastS.toFixed(0)} s past that`);
  });

  it('or sent away on a way round and back again for as long', () => {
    const match = shutGap({ floorM: 1800 });
    match.world.detour.find = (_terrain, _works, _hulls, _hull, out) => {
      out.push(2000, 3125);
      return 'on';
    };
    const eid = hull(match, OWN, [UnitKind.Corvette, 2700, 3125]);
    match.orderMove(0, eid, 5000, 3125);
    assert.ok(untilEnded(match, [eid], 700) < 700, 'still under way after 700 s');
  });

  it('or the gap between two buildings that it does not fit, as soon as it is stopped there', () => {
    const match = water();
    refineries(match, OWN, 40);
    const eid = hull(match, OWN, [UnitKind.LightScout, 1800, 3000]);
    match.orderMove(0, eid, 3000, 3000);
    const track: number[] = [];
    until(match, () => {
      track.push(Position.x[eid]!);
      return MoveOrder.active[eid] === 0;
    });
    const lastM = track.at(-1)! - track.at(-1 - SIM.TICK_HZ)!;
    assert.ok(lastM > 50, `it stood there, and made ${lastM.toFixed(0)} m in the last second`);
  });

  it('or a parked hull that corks the way, and is too wide to go on through it', () => {
    // Between a building and the map's edge, by the one gap of a wall.
    const match = water((terrain) => terrain.fillGround(250, 3000, 8750, 250, { floorM: 100 }));
    work(match, OWN, StructureKind.Refinery, [204, 3125]);
    const lie: Hull[] = [[UnitKind.Freighter, 0, 3209]];
    const out = trip(match, lie, OWN, [UnitKind.LightScout, 125, 4200], [125, 2000], 120);
    assert.ok(out.shortM > 1000, 'the premise: it does not get through');
    assert.ok(out.seconds < 40, `it ended after ${out.seconds.toFixed(0)} s`);
  });

  const wall = () => water((terrain) => terrain.fillGround(3000, 0, 250, 9000, { floorM: 100 }));

  it('or a wall with no gap at all, once it has run into something on its way', () => {
    const match = wall();
    hull(match, OWN, [UnitKind.Cruiser, 2400, 3000]);
    const eid = hull(match, OWN, [UnitKind.Corvette, 1500, 3000]);
    match.orderMove(0, eid, 5000, 3000);
    assert.ok(untilEnded(match, [eid], 400) < 400, 'still under way after 400 s');
  });

  it('but not a climb of three minutes that takes it over what is beside it', () => {
    const match = water((terrain) => {
      terrain.fillGround(0, 0, 4500, 9000, { floorM: 300 });
      terrain.fillGround(0, 3000, 4000, 250, { floorM: 3000 });
    });
    work(match, OWN, StructureKind.Refinery, [2000, 3125]);
    const eid = hull(match, OWN, [UnitKind.Corvette, 1700, 3125], 2970);
    Health.hp[eid] = Health.max[eid] = 1e9;
    match.orderMove(0, eid, 5000, 3125, false, 250);
    assert.ok(untilEnded(match, [eid], 300) < 300, 'still under way after 300 s');
    assert.ok(offM(eid, [5000, 3125]) < 10, `${offM(eid, [5000, 3125]).toFixed(0)} m short`);
  });

  it('nor one that nothing but the ground holds: it waits for that to open', () => {
    const match = wall();
    const eid = hull(match, OWN, [UnitKind.Corvette, 1500, 3000]);
    match.orderMove(0, eid, 5000, 3000);
    advance(match, 500);
    assert.equal(MoveOrder.active[eid], 1, 'it has given up');
    match.world.terrain.fillGround(3000, 2750, 250, 500, { floorM: 1800 });
    assert.ok(untilEnded(match, [eid], 60) < 60, 'still under way a minute after it opened');
    assert.ok(offM(eid, [5000, 3000]) < 10, `${offM(eid, [5000, 3000]).toFixed(0)} m short`);
  });

  it('nor the rounds of a hauler, which is under way to its field till the gap to that opens', () => {
    const match = water((terrain) => {
      terrain.fillGround(3500, 0, 250, 9000, { floorM: 100 });
      terrain.fillGround(3500, 3000, 250, 250, { floorM: 1800 });
    });
    match.addPlayer(0, Faction.Bathyarch);
    const shuts = work(match, OWN, StructureKind.Refinery, [3625, 3125]);
    const eid = hull(match, OWN, [UnitKind.Harvester, 2700, 3125]);
    match.orderHarvest(0, eid, spawnResourceNode(match.world, 5000, 3125));
    for (let tick = 0; tick < 400 * SIM.TICK_HZ; tick++) {
      step(match);
      assert.equal(
        MoveOrder.active[eid],
        1,
        `it stopped after ${(tick / SIM.TICK_HZ).toFixed(0)} s`
      );
    }
    Health.hp[shuts] = 0;
    advance(match, 60);
    assert.ok(Harvester.cargo[eid]! > 0, 'it mined nothing a minute after that');
  });

  for (const [kind, cutS] of [
    [UnitKind.Bulwark, 0],
    [UnitKind.Corvette, 500],
  ] as const) {
    const meanwhile = cutS === 0 ? 'sails that long round a ridge' : 'has its engine cut that long';
    it(`nor a move that ${meanwhile}, and is held again beyond: ${UnitKind[kind]}`, () => {
      // The ridge shuts its route as it dives, and the way round is three times as long.
      const match = water((terrain) => terrain.fillGround(3000, 0, 500, 7500, { floorM: 900 }));
      for (const [x, y] of [
        [1200, 840],
        [1200, 1160],
        [3680, 5800],
        [4000, 5800],
        [4320, 5800],
        [4640, 5800],
      ] as const) {
        work(match, OWN, StructureKind.Refinery, [x, y]);
      }
      const eid = hull(match, OWN, [kind, 1000, 1000]);
      match.orderMove(0, eid, 5000, 1000, false, 1500);
      until(match, () => (match.world.paths.get(eid)?.detour.length ?? 0) > 0);
      match.setEngineOff(0, eid, cutS > 0);
      advance(match, cutS);
      match.setEngineOff(0, eid, false);
      assert.ok(untilEnded(match, [eid], 700) < 700, 'still under way after 700 s');
      assert.ok(offM(eid, [5000, 1000]) < 10, `${offM(eid, [5000, 1000]).toFixed(0)} m short`);
    });
  }

  for (const [mapId, kind, at, mover, to] of [
    [
      'ventfront-divide',
      StructureKind.Slipway,
      [6698, 2819],
      [UnitKind.Bulwark, 5773, 3952],
      [6802, 2828],
    ],
    [
      'kelp-labyrinth',
      StructureKind.Refinery,
      [2011, 4223],
      [UnitKind.Bulwark, 1681, 3498],
      [2090, 4255],
    ],
    // Sent to that edge, it stood at the foot of the wall below it for good.
    [
      'kelp-labyrinth',
      StructureKind.Foundry,
      [3159, 5424],
      [UnitKind.Cruiser, 1233, 4532],
      [3149, 5524],
    ],
  ] as const) {
    it(`on a ${StructureKind[kind]}, at an edge of it over the ground it was sent to`, () => {
      // It came in over the deep, and the edge was asked for water at the depth it had there.
      const match = onMap(mapId);
      const floorAt = ([x, y]: Place): number => match.world.terrain.floorAt(x, y);
      work(match, OWN, kind, at);
      const eid = hull(match, OWN, mover, floorAt([mover[1], mover[2]]) - 30);
      match.orderMove(0, eid, to[0], to[1], false, floorAt(to));
      assert.ok(untilEnded(match, [eid], 200) < 200, 'still under way after 200 s');
      assert.equal(floorAt(placeOf(eid)), floorAt(to));
    });
  }

  it('or as deep as it was told, and not at an edge over a shelf above that', () => {
    const match = onMap('ventfront-divide');
    work(match, OWN, StructureKind.SentinelTurret, [2367, 1382]);
    const eid = hull(match, OWN, [UnitKind.Freighter, 2626, 212], 1751);
    match.orderMove(0, eid, 2281, 1393, false, 1070);
    assert.ok(untilEnded(match, [eid], 120) < 120, 'still under way after 120 s');
    advance(match, 60);
    assert.equal(Position.depth[eid], 1070);
  });

  it('or at the nearest with water, where the ground is as deep as at the click nowhere round it', () => {
    const match = water((terrain) => {
      terrain.fillGround(0, 0, 9000, 9000, { floorM: 700 });
      terrain.fillGround(3000, 3000, 250, 250, { floorM: 1800 });
    });
    work(match, OWN, StructureKind.Refinery, [3125, 3125]);
    const eid = hull(match, OWN, [UnitKind.Cruiser, 2000, 3125], 670);
    match.orderMove(0, eid, 3200, 3125, false, 1800);
    assert.ok(untilEnded(match, [eid], 60) < 60, 'still under way after 60 s');
    const [x, y] = placeOf(eid);
    assert.ok(x > 3300, `it ended on the side it came from, at ${x.toFixed(0)}, ${y.toFixed(0)}`);
  });

  it('or in a passage lower than the clearance it keeps over the floor', () => {
    const match = water((terrain) => {
      terrain.fillGround(0, 0, 9000, 9000, { floorM: 900, ceilingM: 880 });
    });
    work(match, OWN, StructureKind.Refinery, [3125, 3125]);
    const eid = hull(match, OWN, [UnitKind.Cruiser, 2000, 3125], 880);
    match.orderMove(0, eid, 3200, 3125, false, 900);
    assert.ok(untilEnded(match, [eid], 60) < 60, 'still under way after 60 s');
    const [x, y] = placeOf(eid);
    assert.ok(x > 3300, `it ended on the side it came from, at ${x.toFixed(0)}, ${y.toFixed(0)}`);
  });

  it('or where the edge of it that is nearest the click is in rock', () => {
    const match = water((terrain) => terrain.fillGround(500, 1500, 250, 250, { floorM: 100 }));
    work(match, OWN, StructureKind.BioReactor, [398, 1635]);
    const eid = hull(match, OWN, [UnitKind.Freighter, 1328, 2443]);
    match.orderMove(0, eid, 455, 1678);
    assert.ok(untilEnded(match, [eid], 60) < 60, 'still under way after 60 s');
    assert.ok(
      offM(eid, [398, 1635]) < 180,
      `it ended ${offM(eid, [398, 1635]).toFixed(0)} m off it`
    );
  });

  it('or a metre off that edge, where another holds it off', () => {
    const match = water((terrain) => terrain.fillGround(2750, 750, 250, 250, { floorM: 100 }));
    work(match, OWN, StructureKind.BioReactor, [2867, 721]);
    const pair = (
      [
        [1374, 2093],
        [1696, 1961],
      ] as const
    ).map((at) => hull(match, OWN, [UnitKind.Tender, ...at]));
    match.orderMoves(0, pair, 2840, 717);
    assert.ok(untilEnded(match, pair, 90) < 90, 'one is still under way after 90 s');
  });

  it('or between two buildings, whose edges each lie in the other', () => {
    // A way led through each of them in turn to the edge of the other, round and round them.
    const match = water();
    work(match, THEIRS, StructureKind.Bastion, [817, 4001]);
    work(match, OWN, StructureKind.Refinery, [536, 3575]);
    hull(match, OWN, [UnitKind.Harvester, 833, 3650]);
    const eid = hull(match, OWN, [UnitKind.Bulwark, 1300, 3000]);
    match.orderMove(0, eid, 660, 3789);
    assert.ok(untilEnded(match, [eid], 90) < 90, 'still under way after 90 s');
  });

  it('in an enemy’s building, and it knows there what it ran into on the way', () => {
    // Sent to its edge from the click, it took that for a new order, and began again.
    const match = water();
    work(match, THEIRS, StructureKind.Refinery, [3000, 3000]);
    work(match, THEIRS, StructureKind.Bastion, [4000, 3000]);
    const eid = hull(match, OWN, [UnitKind.Corvette, 2300, 3000]);
    match.orderMove(0, eid, 4050, 3000);
    advance(match, 30);
    assert.ok(offM(eid, [4000, 3000]) < 270, 'the premise: it is at the second');
    const met = match.world.paths.get(eid)!.metWorks.map(({ x }) => x);
    assert.deepEqual(met, [3000, 4000]);
    assert.ok(untilEnded(match, [eid], 30) < 30, 'still under way after 60 s');
  });

  it('five that meet in lanes as wide as one of them', () => {
    // Sent on round the rock to the far side of their place, two stood there in each other's way.
    const match = water((terrain) => {
      for (const [x, y] of [
        [750, 1250],
        [1750, 1000],
        [1750, 1750],
        [2250, 2750],
        [2500, 3000],
      ] as const) {
        terrain.fillGround(x, y, 250, 250, { floorM: 100 });
      }
    }, 5000);
    work(match, OWN, StructureKind.Slipway, [743.2386913336813, 1106.432307139039]);
    hull(match, OWN, [UnitKind.Corvette, 28.27717736363411, 1368.1646544020623]);
    const fleet = (
      [
        [3558.4308859193698, 3489.7995232604444],
        [3331.062496546656, 3615.0514788459986],
        [3702.3523582844064, 3369.366768980399],
        [3322.7711846353486, 3418.2652093004435],
        [3471.3550963439047, 3718.880948261358],
      ] as const
    ).map((at) => hull(match, OWN, [UnitKind.Freighter, ...at]));
    match.orderMoves(0, fleet, 784.9676249129698, 1072.3936247080564);
    assert.ok(untilEnded(match, fleet, 300) < 300, 'one is still under way after 300 s');
  });

  for (const between of ['two buildings', 'two parked hulls'] as const) {
    it(`two that meet head-on between ${between}, where neither can pass the other`, () => {
      const match = water();
      if (between === 'two buildings') refineries(match, OWN, 160);
      else for (const y of [2855, 3145]) hull(match, OWN, [UnitKind.Cruiser, 3000, y]);
      const [a, b] = [2200, 3800].map((x) => hull(match, OWN, [UnitKind.Cruiser, x, 3000]));
      match.orderMove(0, a!, 3900, 3000);
      match.orderMove(0, b!, 2100, 3000);
      assert.ok(untilEnded(match, [a!, b!], 120) < 120, 'one is still under way after 120 s');
      const shortM = Math.max(offM(a!, [3900, 3000]), offM(b!, [2100, 3000]));
      assert.ok(shortM < 10, `one ended ${shortM.toFixed(0)} m short`);
    });
  }

  it('a gap between two parked hulls that is 3 m too narrow for it', () => {
    // Taken to slip through, it was told so each second for five minutes.
    const match = water();
    for (const [x, y] of [
      [2948.2, 2948],
      [3065.2, 3037.1],
    ] as const) {
      hull(match, OWN, [UnitKind.Harvester, x, y]);
    }
    const eid = hull(match, OWN, [UnitKind.Harvester, 3000, 3000]);
    match.setSilentRunning(0, eid, true);
    match.orderMove(0, eid, 4300, 900);
    assert.ok(untilEnded(match, [eid], 200) < 200, 'still under way after 200 s');
    assert.ok(offM(eid, [4300, 900]) < 10, `${offM(eid, [4300, 900]).toFixed(0)} m short`);
  });

  it('a corner of rock at which its way round turns, and that it slid back along for good', () => {
    const match = water((terrain) => {
      terrain.fillGround(2000, 4500, 250, 250, SOLID);
      terrain.fillGround(2750, 5000, 250, 250, SOLID);
    });
    work(match, OWN, StructureKind.Foundry, [1915, 4817]);
    const past = trip(match, [], OWN, [UnitKind.Bulwark, 1360, 4541], [3469, 5024]);
    assert.ok(past.ended && past.shortM < 10, `${past.shortM.toFixed(0)} m short`);
  });

  it('a dead end it was held in before', () => {
    // Among an enemy's buildings, which it learns one by one, it was sent back into it.
    const match = onMap('abyssal-rift-corridor');
    for (const [kind, x, y] of [
      [StructureKind.Refinery, 6001, 889],
      [StructureKind.SentinelTurret, 6133, 529],
      [StructureKind.BioReactor, 5728, 651],
      [StructureKind.Foundry, 6333, 734],
    ] as const) {
      work(match, THEIRS, kind, [x, y]);
    }
    const lie: Hull[] = [[UnitKind.Bulwark, 5946, 468]];
    const out = trip(match, lie, OWN, [UnitKind.Bulwark, 6011, 647], [5928, 1785], 150);
    assert.ok(out.ended && out.shortM < 10, `after ${out.seconds} s, ${out.shortM.toFixed(0)} m`);
  });

  it('and of two such places the one farther on, whichever it was held at last', () => {
    const match = water((terrain) => {
      terrain.fillGround(3500, 3250, 250, 250, { floorM: 100 });
      terrain.fillGround(4000, 3000, 250, 250, { floorM: 100 });
    });
    work(match, THEIRS, StructureKind.Refinery, [3743, 3219]);
    work(match, OWN, StructureKind.Slipway, [3775, 3729]);
    work(match, OWN, StructureKind.Refinery, [4114, 3410]);
    hull(match, OWN, [UnitKind.Bulwark, 3852, 2930]);
    hull(match, THEIRS, [UnitKind.Cruiser, 4092, 2952]);
    const eid = hull(match, OWN, [UnitKind.Cruiser, 2559, 3646]);
    match.orderMove(0, eid, 4181, 3292);
    assert.ok(untilEnded(match, [eid], 110) < 110, 'still under way after 110 s');
  });

  it('and never takes the way it has left now for the way it had left where it was held', () => {
    // As it dives a ridge shuts its route, and the way round is three times as long.
    const match = water((terrain) => terrain.fillGround(3000, 0, 500, 6000, { floorM: 900 }));
    for (const [x, y] of [
      [1500, 840],
      [1500, 1160],
      [2775, 2700],
      [3095, 2700],
    ] as const) {
      work(match, OWN, StructureKind.Refinery, [x, y]);
    }
    const eid = hull(match, OWN, [UnitKind.Corvette, 1000, 1000]);
    match.orderMove(0, eid, 5000, 1000, false, 1500);
    assert.ok(untilEnded(match, [eid], 220) < 220, 'still under way after 220 s');
    assert.ok(offM(eid, [5000, 1000]) < 10, `${offM(eid, [5000, 1000]).toFixed(0)} m short`);
  });

  it('nor in a chase, whose order moves on ahead of it', () => {
    const match = water(undefined, 16000);
    match.addPlayer(0, Faction.Bathyarch);
    match.addPlayer(1, Faction.Pelagia);
    for (const x of [2200, 4200]) {
      for (const y of [4340, 4660]) work(match, OWN, StructureKind.Refinery, [x, y]);
    }
    // Ears off its line, so that the contact is held.
    for (const x of [3000, 6000, 9000]) hull(match, OWN, [UnitKind.LightScout, x, 6000]);
    const eid = hull(match, { ...OWN, weaponsCold: false }, [UnitKind.Cruiser, 1600, 4500]);
    const prey = hull(match, THEIRS, [UnitKind.Clarion, 3400, 4500]);
    Health.hp[prey] = 1e9;
    match.orderAttackContact(0, eid, heard(match));
    match.orderMove(1, prey, 15500, 4500);
    advance(match, 110);
    assert.ok(Weapon.orderedTargetEid[eid] === prey, 'the premise: it is after it still');
    assert.ok(Position.x[eid]! > 4500, `it stands at the second pair, x ${Position.x[eid]}`);
    const { heldX } = match.world.paths.get(eid)!;
    assert.ok(heldX > 3500, `it knows it was held at x ${heldX.toFixed(0)}, and not since`);
  });

  /** A wall of rock with one gap in it. */
  function gapInWall(wideM = 250, thickM = 500): Match {
    return water((terrain) => {
      terrain.fillGround(5000, 0, thickM, 9000, { floorM: 100 });
      terrain.fillGround(5000, 4500, thickM, wideM, { floorM: 1800 });
    });
  }

  it('nor gives up in the line before a gap that its own fleet is passing through', () => {
    const match = gapInWall();
    const fleet = (
      [
        [3785, 4638],
        [3244, 4894],
        [3562, 5039],
        [3677, 4858],
        [3615, 4651],
        [3417, 5133],
        [3645, 4436],
      ] as const
    ).map((at) => hull(match, OWN, [UnitKind.Freighter, ...at]));
    match.orderMoves(0, fleet, 7235, 4562);
    assert.ok(untilEnded(match, fleet, 280) < 280, 'one is still under way after 280 s');
    const farM = Math.max(...fleet.map((eid) => offM(eid, [7235, 4562])));
    assert.ok(farM < 500, `one gave up ${farM.toFixed(0)} m off`);
  });

  /** Hulls that are sent past each other through that gap. */
  interface Meeting {
    going: readonly Hull[];
    to: Place;
    coming?: readonly Hull[];
    back?: Place;
    /** Whose those are that come. */
    comes?: typeof OWN;
    /** Those that are parked in the gap and about it, and whose. */
    parked?: readonly Hull[];
    lies?: typeof OWN;
    /** An enemy's buildings there. */
    works?: readonly (readonly [StructureKind, number, number])[];
    wideM?: number;
  }

  /** For how long those of a meeting are under way, and how far off their places they end. */
  function meetInGap(meeting: Meeting) {
    const { going, to, coming = [], back = to, comes = THEIRS, parked = [], lies = OWN } = meeting;
    const match = gapInWall(meeting.wideM);
    for (const [kind, ...at] of meeting.works ?? []) work(match, THEIRS, kind, at);
    for (const it of parked) hull(match, lies, it);
    const ours = going.map((it) => hull(match, OWN, it));
    const others = coming.map((it) => hull(match, comes, it));
    match.orderMoves(0, ours, ...to);
    match.orderMoves(comes.slot, others, ...back);
    const seconds = untilEnded(match, [...ours, ...others], 400);
    const offs = [...ours.map((eid) => offM(eid, to)), ...others.map((eid) => offM(eid, back))];
    return { seconds, farM: Math.max(...offs) };
  }

  it('nor where others under way shut it off in the gap, who yet sail on', () => {
    const { seconds, farM } = meetInGap({
      going: [
        [UnitKind.Freighter, 4063, 4235],
        [UnitKind.Freighter, 4012, 4878],
      ],
      to: [7940, 4865],
      coming: [
        [UnitKind.Freighter, 6962, 4602],
        [UnitKind.Freighter, 6465, 4485],
      ],
      back: [2596, 4993],
    });
    assert.ok(seconds < 250, `one is still under way after ${seconds.toFixed(0)} s`);
    assert.ok(farM < 300, `one gave up ${farM.toFixed(0)} m off`);
  });

  it('nor do two abreast that meet two in it, head-on: they go round each other', () => {
    // Each waited for the others to clear the gap, and after a minute of that they all gave up.
    const abreast = (x: number): Hull[] => [
      [UnitKind.Bulwark, x, 4515],
      [UnitKind.Bulwark, x, 4735],
    ];
    const { seconds, farM } = meetInGap({
      going: abreast(4200),
      to: [7900, 4625],
      coming: abreast(6300),
      back: [2600, 4625],
    });
    assert.ok(seconds < 160, `one is still under way after ${seconds.toFixed(0)} s`);
    assert.ok(farM < 200, `one gave up ${farM.toFixed(0)} m off`);
  });

  const AMONG_PARKED: readonly (readonly [which: string, Meeting])[] = [
    [
      // Each waited for the other, and nobody made room.
      'do two that meet among parked hulls, which shut the way for both',
      {
        going: [[UnitKind.Bulwark, 3700, 4400]],
        to: [7500, 4000],
        coming: [[UnitKind.Cruiser, 6500, 4400]],
        back: [3000, 5000],
        parked: [
          [UnitKind.Freighter, 5100, 4700],
          [UnitKind.Bulwark, 5100, 4500],
        ],
        works: [[StructureKind.Refinery, 4800, 4700]],
      },
    ],
    [
      // Its way led round the other, and the parked one was not in it.
      'do three that meet about one parked in the mouth, and lie against each other there',
      {
        going: [[UnitKind.Bulwark, 4000, 4600]],
        to: [7500, 5000],
        coming: [
          [UnitKind.Freighter, 6600, 4500],
          [UnitKind.Freighter, 6500, 4900],
        ],
        back: [3000, 4500],
        parked: [[UnitKind.Cruiser, 5000, 4700]],
      },
    ],
    [
      // That one held it for five seconds, and it took that for the doing of those at rest.
      'does one that presses on among parked hulls, and meets another under way there',
      {
        going: [[UnitKind.Cruiser, 3600, 4500]],
        to: [8000, 4600],
        coming: [[UnitKind.Harvester, 6700, 5100]],
        back: [3000, 5000],
        parked: [
          [UnitKind.Freighter, 4900, 4500],
          [UnitKind.Freighter, 5000, 4600],
        ],
        lies: THEIRS,
      },
    ],
    [
      // At each spot it began to wait anew, and never came to where the others make room.
      'does one that is shoved from spot to spot as it waits',
      {
        going: [
          [UnitKind.Freighter, 3800, 4500],
          [UnitKind.Freighter, 3800, 4700],
        ],
        to: [7500, 4500],
        coming: [[UnitKind.Bulwark, 6800, 4700]],
        back: [2600, 4200],
        comes: OWN,
        parked: [
          [UnitKind.Freighter, 5100, 4850],
          [UnitKind.Freighter, 4950, 4700],
          [UnitKind.Cruiser, 5100, 4600],
        ],
        wideM: 500,
      },
    ],
    [
      // It was taken for a gap that no hull fits, and its move ended at once.
      'does one in the notch between two buildings that another under way holds in there',
      {
        going: [
          [UnitKind.Freighter, 6300, 4500],
          [UnitKind.Freighter, 7000, 5000],
        ],
        to: [2700, 4600],
        parked: [[UnitKind.Corvette, 5310, 4520]],
        works: [
          [StructureKind.VentTap, 5450, 4750],
          [StructureKind.BaffleBarge, 5500, 5000],
          [StructureKind.VentTap, 5300, 5100],
        ],
        wideM: 500,
      },
    ],
  ];
  for (const [which, meeting] of AMONG_PARKED) {
    it(`nor ${which}`, () => {
      const { seconds, farM } = meetInGap(meeting);
      assert.ok(seconds < 300, `one is still under way after ${seconds.toFixed(0)} s`);
      assert.ok(farM < 300, `one gave up ${farM.toFixed(0)} m off`);
    });
  }

  /** Pairs of Refineries from (3000, 3000) on east, as far apart across it as a Cruiser is wide. */
  function narrowLane(match: Match, pairs: number): number {
    const { radiusM } = structureStatsFor(StructureKind.Refinery);
    for (let i = 0; i < pairs; i++) {
      for (const side of [-1, 1]) {
        const at = [3000 + 2 * i * radiusM, 3000 + side * (radiusM + 75)] as const;
        work(match, OWN, StructureKind.Refinery, at);
      }
    }
    return radiusM;
  }

  it('nor does one that has waited for a minute in all, but for less at any one spot', () => {
    // The other is turned about after 50 seconds, comes back, and is turned about once more.
    const match = water();
    narrowLane(match, 5);
    const eid = hull(match, OWN, [UnitKind.Cruiser, 2600, 3000]);
    const other = hull(match, OWN, [UnitKind.Cruiser, 4500, 3000]);
    match.orderMove(0, eid, 5400, 3000);
    for (const waitS of [50, 30]) {
      match.orderMove(0, other, 1500, 3000);
      until(match, () => offM(eid, placeOf(other)) < 135);
      advance(match, waitS);
      match.orderMove(0, other, 5400, 4000);
      advance(match, 5);
    }
    advance(match, 60);
    const shortM = offM(eid, [5400, 3000]);
    assert.ok(shortM < 10, `it gave up ${shortM.toFixed(0)} m off`);
  });

  it('but they do after a minute where neither can: in a dead end as wide as one of them', () => {
    const match = water();
    const radiusM = narrowLane(match, 3);
    work(match, OWN, StructureKind.Refinery, [3000 + 6 * radiusM, 3000]);
    const end: Place = [3000 + 4 * radiusM, 3000];
    const goes = hull(match, OWN, [UnitKind.Cruiser, ...end]);
    const comes = hull(match, OWN, [UnitKind.Cruiser, 2850, 3000]);
    match.orderMove(0, goes, 1400, 3000);
    match.orderMove(0, comes, ...end);
    const seconds = untilEnded(match, [goes, comes], 400);
    assert.ok(offM(comes, end) > 200, 'the premise: they meet in there');
    assert.ok(seconds > 60, `they waited for ${seconds.toFixed(0)} s and no longer`);
    assert.ok(seconds < 120, `one is still under way after ${seconds.toFixed(0)} s`);
  });

  it('and soon where a building shuts the gap for a whole fleet, though that is all under way', () => {
    const match = gapInWall();
    work(match, OWN, StructureKind.Refinery, [5250, 4625]);
    const fleet = [4300, 4165].flatMap((x) => {
      return [4560, 4695].map((y) => hull(match, OWN, [UnitKind.Cruiser, x, y]));
    });
    match.orderMoves(0, fleet, 7000, 4625);
    const seconds = untilEnded(match, fleet, 200);
    assert.ok(seconds < 50, `one is still under way after ${seconds.toFixed(0)} s`);
  });

  it('a wall of parked hulls, afresh on each leg of a hauler’s rounds, and moves none', () => {
    // How near its depot it had been on the last leg was taken for its way out on the next.
    const match = water();
    match.addPlayer(0, Faction.Bathyarch);
    const node = spawnResourceNode(match.world, 5500, 3000);
    work(match, OWN, StructureKind.Refinery, [3000, 3000]);
    work(match, THEIRS, StructureKind.BioReactor, [4600, 3060]);
    const lie = [-2, -1, 0, 1, 2].map((i) => {
      return hull(match, i === 0 ? THEIRS : OWN, [UnitKind.Cruiser, 3420, 3000 + 132 * i]);
    });
    const lay = lie.map(placeOf);
    const eid = hull(match, OWN, [UnitKind.Harvester, 3200, 3000]);
    match.orderHarvest(0, eid, node);
    // At the end of each leg: the hulls it ran into, the building, whether it was held, and how
    // often it has waited for one under way.
    const knows = (): number[] => {
      const { metHulls, metWorks, heldX, waits } = match.world.paths.get(eid)!;
      const it = metWorks.filter(({ x }) => x === 4600);
      return [metHulls.length, it.length, Number.isNaN(heldX) ? 0 : 1, waits];
    };
    const knew: number[][] = [];
    let leg = Harvester.mode[eid]!;
    for (let tick = 0; tick < 240 * SIM.TICK_HZ; tick++) {
      step(match);
      if (Harvester.mode[eid] === leg) continue;
      leg = Harvester.mode[eid]!;
      knew.push(knows());
      // None is under way here, so as if one had been.
      match.world.paths.get(eid)!.waits = 7;
      step(match);
      if (leg === HarvestMode.Mining) continue;
      assert.deepEqual(knows(), [0, 0, 0, 0], 'it knows the last leg');
    }
    assert.ok(knew.length >= 3, 'the premise: out, home and out again');
    // The one hull of the wall that is another navy's, and never those of its own.
    assert.deepEqual(
      [0, 1, 2].map((i) => Math.max(...knew.map((it) => it[i]!))),
      [1, 1, 1]
    );
    const movedM = Math.max(...lie.map((it, i) => offM(it, lay[i]!)));
    assert.ok(movedM < 1, `it moved one ${movedM.toFixed(0)} m`);
  });

  it('the edge of the map', () => {
    // The way out from between the two led over water that is not there.
    const lie: Hull[] = [
      [UnitKind.Cruiser, 7871.5, 3950.4],
      [UnitKind.Cruiser, 7994, 4118.8],
    ];
    const match = water(undefined, 8000);
    const out = trip(match, lie, OWN, [UnitKind.Bulwark, 8000, 3979], [7074, 4539], 120);
    assert.ok(out.ended && out.shortM < 10, `after ${out.seconds} s, ${out.shortM.toFixed(0)} m`);
  });

  for (const [kind, x, to] of [
    [UnitKind.Cruiser, 230, [30, 4767]],
    // A way was found to a point off the map as well, 5 m from the hull.
    [UnitKind.LightScout, 174, [0, 4676]],
  ] as const) {
    it(`and a building that shuts the water along it, for a ${UnitKind[kind]}`, () => {
      const match = water();
      work(match, OWN, StructureKind.Slipway, [x, 4767]);
      const eid = hull(match, OWN, [kind, 600, 3500]);
      match.orderMove(0, eid, to[0], to[1]);
      assert.ok(untilEnded(match, [eid], 60) < 60, 'still under way after 60 s');
    });
  }

  it('two parked hulls on the long way round its own base', () => {
    // Clear of the last it pressed on, it keeps to the way it has: asked for again each second
    // from farther off, that was now found and now not.
    const match = onMap('kelp-labyrinth');
    for (const [kind, x, y] of [
      [StructureKind.BioReactor, 5273, 4452],
      [StructureKind.SentinelTurret, 5141, 4118],
      [StructureKind.Bastion, 6358, 4262],
      [StructureKind.Foundry, 5566, 3791],
      [StructureKind.Slipway, 5141, 3809],
      [StructureKind.SentinelTurret, 5329, 4251],
      [StructureKind.BioReactor, 5424, 4634],
    ] as const) {
      work(match, OWN, kind, [x, y]);
    }
    const lie: Hull[] = [
      [UnitKind.Bulwark, 6039, 3946],
      [UnitKind.Tender, 6141, 3847],
    ];
    const past = trip(match, lie, OWN, [UnitKind.Freighter, 5234, 4989], [5720, 4056], 240);
    assert.ok(past.ended && past.shortM < 10, `after ${past.seconds} s`);
  });
});
