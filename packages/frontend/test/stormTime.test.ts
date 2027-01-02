/**
 * A resonance storm in time (stormTime.ts): docs/art-direction.md "A storm",
 * docs/ui-ux.md §11, docs/hazards.md §5; #2643.
 *
 * How much of a storm there is at each moment of its public clock, when it strikes and
 * where. What a test can hold of it: that it strikes as often as it sounds, and no more than
 * §11 lets a second flash; that a strike is one flash; that every player's storm is one
 * storm, however their frames fall; and that none of it strikes outside the rim it takes
 * hull within. How it looks is docs/screenshots/issue-2643/.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HAZARDS, HazardPhase, HIGH_GRAPHICS, type HazardState } from '@echoes/shared';
import { STORM as SOUND } from '../src/audio/storm.ts';
import { ribbonsOf } from '../src/game/stormBodies.ts';
import {
  arcAt,
  arcPower,
  arcsBy,
  chargeAt,
  ringAt,
  sparksOf,
  STORM_ARCS,
  STORM_DIES_S,
  STORM_OVER_S,
  STORM_STANDS_S,
  StormArcs,
  stormClock,
  stormLevel,
  strikeOf,
  type StormArc,
  type StormPlace,
} from '../src/game/stormTime.ts';

const { CHARGE, RING } = HIGH_GRAPHICS.STORM;
const { WARNING_S, ACTIVE_S, DECAY_S } = HAZARDS.STORM;
/** As the map that has them stands one (abyssalRiftCorridor.ts). */
const RADIUS_M = 900;
/** Every twentieth of a second of a storm, and past it. */
const MOMENTS = Array.from({ length: (STORM_OVER_S + 2) * 20 }, (_, i) => i / 20);

/** A storm in the map's corner, over ground that is not level, with crystal stands about it. */
const place = (id: number, stands = 9): StormPlace => {
  const groundAt = (x: number, z: number): number => -308 + 8 * Math.sin(x / 90) * Math.cos(z / 70);
  return {
    id,
    x: 600,
    z: 600,
    radiusM: RADIUS_M,
    floorY: groundAt(600, 600),
    stands: Array.from({ length: stands }, (_, k) => {
      const turn = k * 2.4 + id;
      const r = 120 + ((k * 211 + id * 97) % 620);
      const [x, z] = [600 + Math.cos(turn) * r, 600 + Math.sin(turn) * r].map((m) =>
        Math.max(40, m)
      );
      return { x: x!, y: groundAt(x!, z!) + 34, z: z! };
    }),
    groundAt,
    widthM: 10_000,
    heightM: 6_000,
  };
};
const whole = (at: StormPlace): StormArc[] =>
  Array.from({ length: STORM_ARCS }, (_, n) => strikeOf(at, n)).flat();
/** The most of `times` that any one second holds. */
const mostInASecond = (times: readonly number[]): number =>
  Math.max(0, ...times.map((from) => times.filter((t) => t >= from && t < from + 1).length));

describe('how much of a storm there is', () => {
  const at = (phase: HazardPhase, progress: number): number =>
    stormClock({ phase, progress } as HazardState);

  it('reads its seconds off its public phase', () => {
    assert.equal(at(HazardPhase.Dormant, 0.7), -1, 'asleep it has none');
    assert.equal(at(HazardPhase.Warning, 0), 0);
    assert.equal(at(HazardPhase.Warning, 1), WARNING_S);
    assert.equal(at(HazardPhase.Active, 0), WARNING_S);
    assert.equal(at(HazardPhase.Active, 0.5), WARNING_S + ACTIVE_S / 2);
    assert.equal(at(HazardPhase.Decay, 0), WARNING_S + ACTIVE_S);
    assert.equal(at(HazardPhase.Decay, 1), WARNING_S + ACTIVE_S + DECAY_S);
  });

  it('builds as it gathers, stands at one level, and dies away', () => {
    assert.equal(stormLevel(0), 0);
    assert.ok(stormLevel(0.05) > 0, 'its first frame shows it');
    for (const [i, t] of MOMENTS.entries()) {
      const [level, before] = [stormLevel(t), stormLevel(MOMENTS[Math.max(0, i - 1)]!)];
      if (t <= STORM_STANDS_S) assert.ok(level >= before, `${t} s`);
      else if (t <= STORM_DIES_S) assert.equal(level, 1, `${t} s: one that swelled would end`);
      else assert.ok(level <= before, `${t} s`);
    }
    assert.equal(stormLevel(STORM_OVER_S), 0);
  });

  it('has its floor charged and its edge closed as it sets in, and not before', () => {
    const early = chargeAt(STORM_STANDS_S + CHARGE.CLOSES_S[0]);
    assert.ok(Math.abs(early.band - CHARGE.OPEN) < 1e-9, 'the band waits for the storm');
    const set = chargeAt(STORM_STANDS_S + CHARGE.CLOSES_S[1]);
    assert.deepEqual([set.whole, set.band], [1, 1]);
    // From a stand 500 m from the middle, out past the far edge.
    assert.ok(0.55 * set.runM > RADIUS_M - 300, `${set.runM}`);
    for (const t of MOMENTS.filter((s) => s >= STORM_STANDS_S + 1 && s <= STORM_DIES_S)) {
      assert.deepEqual(chargeAt(t), set, `${t} s: it stands as it set in`);
    }
    for (const [i, t] of MOMENTS.entries()) {
      if (t <= STORM_DIES_S || t > STORM_OVER_S) continue;
      const [now, before] = [chargeAt(t), chargeAt(MOMENTS[i - 1]!)];
      for (const part of ['runM', 'whole', 'band'] as const) assert.ok(now[part] <= before[part]);
    }
    assert.equal(chargeAt(STORM_OVER_S).whole, 0);
  });
});

describe('when a storm strikes', () => {
  it('strikes as often as it sounds', () => {
    const [slow, fast] = SOUND.RATE_HZ;
    const rate = (t: number): number => (arcsBy(t + 0.01) - arcsBy(t - 0.01)) / 0.02;
    assert.ok(Math.abs(rate(0.02) - slow) < 0.02, `${rate(0.02)} a second as it starts to gather`);
    for (const t of [STORM_STANDS_S + 0.1, 27, STORM_DIES_S - 0.1]) {
      assert.ok(Math.abs(rate(t) - fast) < 1e-6, `${rate(t)} a second at ${t} s`);
    }
    assert.ok(Math.abs(rate(STORM_OVER_S - 0.02) - slow) < 0.02, 'and as it is gone');
    for (const t of MOMENTS.filter((s) => s < STORM_OVER_S)) {
      assert.ok(Math.abs(arcAt(arcsBy(t)) - t) < 1e-6, `${t} s`);
    }
    // And what it draws keeps to it: each arc in its own turn.
    for (let n = 0; n < STORM_ARCS; n++) {
      const [{ struckS }] = strikeOf(place(1), n) as [StormArc];
      assert.ok(struckS >= arcAt(n) && struckS < arcAt(n + 1), `arc ${n}`);
    }
  });

  it('holds no more than two great strikes in any second (docs/ui-ux.md §11)', () => {
    for (let id = 1; id <= 60; id++) {
      const greats = whole(place(id)).filter(({ kind }) => kind === 'great');
      const most = mostInASecond(greats.map(({ struckS }) => struckS));
      assert.ok(most <= 2, `storm ${id}: ${most} in a second`);
      assert.ok(greats.length > 50, `storm ${id} does strike: ${greats.length}`);
    }
  });

  it('floods only while it stands, and opens with a small one', () => {
    for (let id = 1; id <= 12; id++) {
      const arcs = whole(place(id));
      const floods = arcs.filter(({ floods }) => floods);
      assert.ok(floods.length > 5);
      for (const { kind, struckS } of floods) {
        assert.equal(kind, 'great');
        assert.ok(struckS >= STORM_STANDS_S && struckS < STORM_DIES_S, `${struckS} s`);
      }
      assert.equal(arcs[0]!.kind, 'snap', 'it gathers');
    }
  });

  it('is one flash a strike: there at once, and only ever less after', () => {
    for (const arc of [...whole(place(3)), ...sparksOf(place(3), 300)]) {
      let last = Infinity;
      for (let age = 0.012; age < arc.lastsS + 0.1; age += 0.004) {
        const now = arcPower(arc, age);
        assert.ok(now <= last + 1e-9, `${arc.kind}, ${age} s after it struck`);
        assert.ok(now >= 0 && now <= 1);
        last = now;
      }
      assert.equal(last, 0, 'and it is gone');
    }
  });

  it('gives no two arcs alive at once one number', () => {
    // A bolt is laid in the buffer by it (stormBodies.ts).
    const arcs = [1, 2, 3, 4].map(() => new StormArcs());
    for (const t of MOMENTS.filter((s) => s < STORM_OVER_S)) {
      const keys = arcs.flatMap((of, i) => of.at(place(i + 1), t).alive.map(({ key }) => key));
      assert.equal(new Set(keys).size, keys.length, `${t} s`);
    }
  });

  it('is one storm for every player, however their frames fall', () => {
    const seen = (everyS: number, fromS: number): Map<number, string> => {
      const arcs = new StormArcs();
      const at = new Map<number, string>();
      for (let t = fromS; t < 30; t += everyS) {
        const now = arcs.at(place(2), t);
        // Both clocks are on whole seconds at the same moments.
        if (Math.abs(t - Math.round(t)) < 1e-6) at.set(Math.round(t), JSON.stringify(now));
      }
      return at;
    };
    const [smooth, slow, late] = [seen(1 / 64, 0), seen(1 / 4, 0), seen(1 / 8, 19)];
    assert.ok(smooth.size === 30 && slow.size === 30 && late.size === 11);
    for (const [t, now] of smooth) {
      assert.equal(slow.get(t), now, `${t} s, at four frames a second`);
      if (late.has(t)) assert.equal(late.get(t), now, `${t} s, for one who joined at 19 s`);
    }
    assert.notEqual(
      JSON.stringify(whole(place(1))),
      JSON.stringify(whole(place(2))),
      'and two storms are two'
    );
  });

  it('strikes inside the rim it takes hull within, and on the map', () => {
    for (const id of [1, 2, 3, 4]) {
      // With no stand in it a storm strikes off its floor, and with one it has no other to reach.
      for (const at of [place(id), place(id, 0), place(id, 1)]) {
        const sparks = MOMENTS.flatMap((t) => sparksOf(at, Math.floor(t * 12)));
        for (const arc of [...whole(at), ...sparks]) {
          for (const end of [arc.from, arc.to, ...(arc.mid === null ? [] : [arc.mid])]) {
            assert.ok(Math.hypot(end.x - at.x, end.z - at.z) <= at.radiusM, `arc ${arc.key}`);
            assert.ok(end.x > 0 && end.z > 0, `arc ${arc.key} is on the map`);
          }
        }
        // Its line is thrown about between those ends, and its limbs off it.
        for (const arc of whole(at)) {
          for (const { line } of ribbonsOf(arc)) {
            for (const p of line) {
              const past = Math.hypot(p.x - at.x, p.z - at.z) - at.radiusM;
              assert.ok(past < 30, `arc ${arc.key} of storm ${id}: ${past} m past the rim`);
            }
          }
        }
      }
    }
  });
});

describe('a ring of sound', () => {
  it('runs out once, fading, and is gone before the charge’s edge', () => {
    let [far, left] = [0, 1];
    for (let age = 0.16; age < RING.RUNS_S; age += 0.02) {
      const ring = ringAt(age, 1);
      assert.ok(ring.runM > far, 'outward, and never back');
      assert.ok(ring.left <= left, 'and only fainter');
      [far, left] = [ring.runM, ring.left];
    }
    assert.ok(far <= RING.RUNS_M[1]);
    for (const age of [-1, 0, RING.RUNS_S, RING.RUNS_S + 1]) assert.equal(ringAt(age, 1).left, 0);
  });

  it('is fainter the less of the storm there is', () => {
    assert.ok(ringAt(0.5, 0.1).left < ringAt(0.5, 1).left);
  });
});
