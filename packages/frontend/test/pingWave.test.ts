/**
 * The ping's wavefront — docs/style-neon-noir.md, "Motion and FX timing", and
 * docs/ui-ux.md §6's Transmit row (#2237). The curve on its own, then the ring the
 * renderer draws from it on the canned match.
 */
import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import type { Graphics } from 'pixi.js';
import { ACTIVE_SONAR, SelfEventKind, type EchoSnapshot, type SelfEvent } from '@echoes/shared';
import { PING_CORE, PING_WAVE_MS, pingWaveAt, type PingWave } from '../src/game/pingWave.ts';
import { UI } from '../src/game/palette.ts';
import { boot } from './support/rendererSmoke.ts';
import { cannedSnapshot } from './support/cannedMatch.ts';

const EMISSION_MS = ACTIVE_SONAR.REVEAL_DURATION_S * 1000;

describe('the ping’s wavefront', () => {
  it('runs to 2,400 m in a second and a half, at one speed', () => {
    assert.equal(PING_WAVE_MS, 1500);
    for (const share of [0, 0.25, 0.5, 0.75]) {
      const wave: PingWave = pingWaveAt(share * PING_WAVE_MS)!;
      assert.ok(Math.abs(wave.radiusM - share * ACTIVE_SONAR.SELF_REVEAL_RADIUS_M) < 1e-6);
      assert.equal(wave.front, true);
      assert.equal(wave.strength, 1);
    }
  });

  it('leaves an afterimage at 2,400 m that only fades, and is gone with the emission', () => {
    let last = 1;
    for (let ms = PING_WAVE_MS; ms < EMISSION_MS; ms += 50) {
      const wave: PingWave = pingWaveAt(ms)!;
      assert.equal(wave.radiusM, ACTIVE_SONAR.SELF_REVEAL_RADIUS_M);
      assert.equal(wave.front, false, 'white is the moving front’s alone');
      assert.ok(wave.strength <= last && wave.strength > 0, `${wave.strength} after ${last}`);
      last = wave.strength;
    }
    assert.equal(pingWaveAt(EMISSION_MS), null);
    assert.equal(pingWaveAt(-1), null);
  });
});

describe('the wavefront on the chart', () => {
  interface Ring {
    x: number;
    y: number;
    radiusM: number;
    colors: number[];
  }

  /** The canned match on a held clock, and every circle the wavefront pass strokes. */
  async function charted(reducedMotion = false) {
    let now = 100_000;
    const clock = mock.method(performance, 'now', () => now);
    const world = await boot();
    const chart = world.chart as unknown as {
      drawRings(): void;
      drawPingWaves?(g: Graphics): void;
      traceCircle(g: Graphics, x: number, y: number, radiusM: number, ...rest: unknown[]): boolean;
    };
    world.chart.setReducedMotion(reducedMotion);
    world.conn.setReducedMotion(reducedMotion);
    const hull = cannedSnapshot().units[0]!;
    // Over the hull, so its ring is in the frame from the first metre.
    world.chart.focusOn(hull.x, hull.y);
    const rings: Ring[] = [];
    let passes = 0;
    const drawRings = chart.drawRings.bind(chart);
    chart.drawRings = () => {
      rings.length = 0;
      passes++;
      drawRings();
    };
    // Only what the wavefront's own pass strokes: the layer carries every hull's
    // reach too, and a loud one's is red.
    const drawPingWaves = chart.drawPingWaves?.bind(chart);
    const traceCircle = chart.traceCircle.bind(chart);
    if (drawPingWaves !== undefined) {
      chart.drawPingWaves = (g) => {
        const stroke = g.stroke.bind(g);
        chart.traceCircle = (on, x, y, radiusM, ...rest) => {
          rings.push({ x, y, radiusM, colors: [] });
          return traceCircle(on, x, y, radiusM, ...rest);
        };
        g.stroke = ((style: { color: number }) => {
          rings.at(-1)!.colors.push(style.color);
          return stroke(style);
        }) as typeof g.stroke;
        try {
          drawPingWaves(g);
        } finally {
          g.stroke = stroke;
          chart.traceCircle = traceCircle;
        }
      };
    }
    const tell = (over: Partial<EchoSnapshot>) => {
      const snapshot = { ...cannedSnapshot(), ...over };
      world.chart.applySnapshot(snapshot);
      world.conn.applySnapshot(snapshot);
    };
    const ping = (event: Partial<SelfEvent> = {}, over: Partial<EchoSnapshot> = {}) =>
      tell({
        ...over,
        selfEvents: [{ kind: SelfEventKind.Ping, unitId: hull.id, ...event }],
      });
    /** The wavefront's rings on the frame `ms` on. */
    const after = (ms: number): Ring[] => {
      now += ms;
      world.frame(1);
      return rings.map((ring) => ({ ...ring }));
    };
    return {
      hull,
      ping,
      tell,
      after,
      passes: () => passes,
      done: () => {
        world.teardown();
        clock.mock.restore();
      },
    };
  }

  it('leaves the pinging hull with a white core, and stops at 2,400 m without one', async () => {
    const { hull, ping, after, done } = await charted();
    try {
      assert.deepEqual(after(16), [], 'the premise: nothing is ringed before the ping');
      ping();
      const half = after(PING_WAVE_MS / 2);
      assert.ok(half.length > 0, 'no wavefront was drawn');
      for (const ring of half) {
        assert.deepEqual({ x: ring.x, y: ring.y }, { x: hull.x, y: hull.y });
        assert.ok(Math.abs(ring.radiusM - ACTIVE_SONAR.SELF_REVEAL_RADIUS_M / 2) < 1e-6);
      }
      const inks = half.flatMap((ring) => ring.colors);
      assert.ok(inks.includes(UI.threat) && inks.includes(PING_CORE), 'red round a white front');
      const landed = after(PING_WAVE_MS);
      assert.ok(landed.length > 0, 'the afterimage was not drawn');
      assert.ok(landed.every((ring) => ring.radiusM === ACTIVE_SONAR.SELF_REVEAL_RADIUS_M));
      assert.ok(!landed.some((ring) => ring.colors.includes(PING_CORE)), 'white stood still');
      assert.deepEqual(after(PING_WAVE_MS), [], 'it outlived the emission');
    } finally {
      done();
    }
  });

  it('stays where the ping went out from while the hull sails on', async () => {
    const { hull, ping, tell, after, done } = await charted();
    try {
      ping();
      after(200);
      const moved = cannedSnapshot().units.map((unit) =>
        unit.id === hull.id ? { ...unit, x: unit.x + 200 } : unit
      );
      tell({ units: moved, selfEvents: [] });
      const rings = after(300);
      assert.ok(rings.length > 0, 'the premise: the front is still out');
      for (const ring of rings) assert.deepEqual([ring.x, ring.y], [hull.x, hull.y]);
    } finally {
      done();
    }
  });

  it('goes out from a hull sunk before the snapshot that tells of its ping', async () => {
    // The noise was made, and its sweep sounds. The hull is in no snapshot after the one
    // before, so where it stood there is where the ring starts.
    const { hull, ping, tell, after, done } = await charted();
    try {
      tell({ selfEvents: [] });
      ping({}, { units: cannedSnapshot().units.filter((unit) => unit.id !== hull.id) });
      const rings = after(300);
      assert.ok(rings.length > 0, 'a sunk hull’s ping drew nothing');
      for (const ring of rings) assert.deepEqual([ring.x, ring.y], [hull.x, hull.y]);
    } finally {
      done();
    }
  });

  it('is kept under reduced motion, since the motion is the message', async () => {
    const { ping, after, done } = await charted(true);
    try {
      ping();
      const [early] = after(300);
      const [late] = after(300);
      assert.ok(early !== undefined && late !== undefined && late.radiusM > early.radiusM);
    } finally {
      done();
    }
  });

  it('is not drawn for a picket’s own cadence, nor for an enemy’s ping', async () => {
    const { ping, after, done } = await charted();
    try {
      ping({ routine: true });
      assert.deepEqual(after(300), [], 'nobody ordered it');
      ping({ kind: SelfEventKind.Exposed, bearing: 0 });
      assert.deepEqual(after(300), [], 'an enemy’s ring would be centred on the enemy');
    } finally {
      done();
    }
  });

  it('is one to a hull, and the ring pass rests again once it is gone', async () => {
    const { ping, tell, after, passes, done } = await charted(true);
    try {
      ping();
      after(600);
      ping();
      const again = after(150);
      assert.equal(new Set(again.map((ring) => ring.radiusM)).size, 1, 'two fronts from one hull');
      // Own ordnance keeps the pass on the frame cadence by itself, and so does the
      // camera's sway: the match has none in the water here, and reduced motion holds
      // the camera.
      tell({ ordnance: [], selfEvents: [] });
      after(EMISSION_MS);
      after(16);
      const rested = passes();
      after(16);
      after(16);
      assert.equal(passes(), rested, 'the ring pass is still on the frame cadence');
    } finally {
      done();
    }
  });
});
