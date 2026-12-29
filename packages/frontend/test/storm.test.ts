/**
 * A resonance storm, at the nodes (#2262) — docs/audio-direction.md §4, "A storm".
 *
 * `ventWatch.test.ts` holds which storms are said. How loud any of it comes out,
 * tools/audio-meter reads off rendered audio. This is what §4 puts in words: it gathers,
 * it stands at one level and does not go off, and it is no higher for any of that.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HAZARDS, HazardPhase, SIM } from '@echoes/shared';
import { HeadlessAudioContext } from './support/headlessAudio.ts';
import type { StubBiquadFilterNode, StubGainNode } from './support/headlessAudio.ts';
import type { StirInput } from '../src/audio/eruption.ts';
import { SNAP_Q, STORM, StormBed, stormMixFor } from '../src/audio/storm.ts';

const TICK_S = 1 / SIM.ECHO_HZ;
const { WARNING_S, ACTIVE_S, DECAY_S } = HAZARDS.STORM;
const storm = (phase: HazardPhase, progress: number): StirInput => ({
  phase,
  progress,
  pan: 0,
  news: false,
});

/** The storm `s` seconds after it starts to gather, and nothing once it is over. */
function at(s: number): StirInput | undefined {
  if (s < WARNING_S) return storm(HazardPhase.Warning, s / WARNING_S);
  if (s < WARNING_S + ACTIVE_S) return storm(HazardPhase.Active, (s - WARNING_S) / ACTIVE_S);
  const left = s - WARNING_S - ACTIVE_S;
  return left < DECAY_S ? storm(HazardPhase.Decay, left / DECAY_S) : undefined;
}

function rig() {
  const context = new HeadlessAudioContext();
  const bus = context.createGain();
  bus.connect(context.destination);
  const from = context.nodes.length;
  return {
    context,
    ctx: context as unknown as AudioContext,
    bus,
    out: bus as unknown as AudioNode,
    made: <T>(kind: string): T[] =>
      context.nodes.slice(from).filter((node) => node.kind === kind) as unknown as T[],
  };
}

/** Every snap placed so far: when, and what it was set to ring at. */
function snaps(made: <T>(kind: string) => T[]): { at: number; hz: number }[] {
  return made<StubBiquadFilterNode>('BiquadFilterNode')
    .filter((ring) => ring.Q.value === SNAP_Q)
    .flatMap((ring) =>
      (ring.inputs[0] as StubGainNode).gain.writes
        .filter((write) => write.value > 0)
        .map(({ at }) => ({
          at,
          hz: ring.frequency.writes.filter((write) => write.at <= at).at(-1)!.value,
        }))
    )
    .sort((a, b) => a.at - b.at);
}

describe('the storm, as a mix (§4)', () => {
  it('swells as it gathers, and then stands at one level for as long as it lasts', () => {
    let last = 0;
    for (let i = 0; i <= 10; i++) {
      const { gain, sheet } = stormMixFor(storm(HazardPhase.Warning, i / 10));
      assert.ok(gain > last, `it did not swell at ${i / 10}`);
      assert.equal(sheet, 0, 'it stood before it had set in');
      last = gain;
    }
    const standing = stormMixFor(storm(HazardPhase.Active, 0));
    assert.ok(Math.abs(standing.gain - last) < 1e-9, 'it set in over a step');
    assert.equal(standing.sheet, 1);
    for (let i = 1; i <= 10; i++) {
      assert.deepEqual(stormMixFor(storm(HazardPhase.Active, i / 10)), standing);
    }
  });

  it('is still heard at the last of its subsiding, which still takes hull', () => {
    const { gain } = stormMixFor(storm(HazardPhase.Decay, 1));
    assert.ok(gain > 0 && gain < STORM.LEVEL);
    assert.equal(stormMixFor(undefined).gain, 0);
    assert.equal(stormMixFor(storm(HazardPhase.Dormant, 0)).gain, 0);
  });
});

describe('the storm, as it is made', () => {
  /** A whole storm, a tick at a time. */
  function weathered() {
    const it = rig();
    const bed = new StormBed(it.ctx, it.out);
    const built = it.context.nodes.length;
    for (let i = 0; i < (WARNING_S + ACTIVE_S) * SIM.ECHO_HZ; i++) {
      const s = i * TICK_S;
      bed.update(stormMixFor(at(s)), 0, i === 0 || s === WARNING_S, it.context.currentTime);
      it.context.advance(TICK_S);
    }
    return { ...it, bed, built };
  }

  it('grows by there being more of it, and no higher', () => {
    // §4 owes the rising gesture to a crush cue, and falling to the Lid.
    const { made } = weathered();
    const all = snaps(made);
    const struck = new Set(all.map(({ at }) => at));
    for (const { frequency } of made<StubBiquadFilterNode>('BiquadFilterNode')) {
      for (const { method, at } of frequency.writes) {
        assert.equal(method, 'setValueAtTime', 'a pitch in it slides');
        assert.ok(struck.has(at), 'a snap changed pitch as it rang');
      }
    }
    const from = (a: number, b: number) => all.filter(({ at }) => at >= a && at < b);
    const [early, late] = [from(1, 6), from(WARNING_S + 2, WARNING_S + 7)];
    assert.ok(late.length > early.length * 1.5, `${early.length}, then ${late.length}`);
    const middle = (some: typeof all): number =>
      some.reduce((sum, { hz }) => sum + Math.log2(hz), 0) / some.length;
    const [gathering, standing] = [from(1, WARNING_S), from(WARNING_S + 1, WARNING_S + ACTIVE_S)];
    assert.ok(Math.abs(middle(standing) - middle(gathering)) < 0.2, 'the whole of it creeps');
    for (const { hz } of all) assert.ok(hz > 160, `${hz} Hz is the contacts' (§10)`);
  });

  it('has no note in it, and keeps no beat', () => {
    const { made } = weathered();
    assert.equal(made('OscillatorNode').length, 0);
    const at = snaps(made)
      .map((each) => each.at)
      .filter((each) => each > WARNING_S + 1);
    // An arc is a run of snaps: what could be a beat is the first of one to the first of the next.
    const arcs = at.filter((each, i) => i === 0 || each - at[i - 1]! > 0.06);
    const gaps = arcs.slice(1).map((each, i) => each - arcs[i]!);
    const mean = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
    const spread = Math.sqrt(gaps.reduce((sum, gap) => sum + (gap - mean) ** 2, 0) / gaps.length);
    assert.ok(spread / mean > 0.35, `gaps ${mean.toFixed(3)} s, spread ${spread.toFixed(3)}`);
  });

  it('breaks out where it is news, and is one size however far on the storm is', () => {
    const first = (news: boolean, input = storm(HazardPhase.Warning, 0)) => {
      const { ctx, out, made } = rig();
      const mix = stormMixFor(input);
      new StormBed(ctx, out).update(mix, 0, news, 0);
      const count = snaps(made).filter(({ at }) => at < 0.3).length;
      const pushed = made<StubGainNode>('GainNode').flatMap(({ gain }) =>
        gain.writes.filter(({ at, value }) => at < 0.1 && value > 0 && value !== mix.gain)
      );
      return { count, loud: mix.gain * Math.max(...pushed.map(({ value }) => value)) };
    };
    assert.ok(first(true).count > 2 * first(false).count + 2);
    const late = first(true, storm(HazardPhase.Active, 0)).loud / first(true).loud;
    assert.ok(Math.abs(late - 1) < 0.02, `${late} as loud`);
  });

  it('goes on through a stall, since stopping is the all-clear', () => {
    const { context, ctx, out, made } = rig();
    const bed = new StormBed(ctx, out);
    for (let i = 0; i < 10; i++) {
      bed.update(stormMixFor(storm(HazardPhase.Active, 0.3)), 0, i === 0, context.currentTime);
      context.advance(TICK_S);
    }
    const last = context.currentTime - TICK_S;
    assert.ok(snaps(made).at(-1)!.at > last + 0.9, 'a page held up for a second said it was over');
  });

  it('builds nothing on a tick, and is rendered only while there is a hull to hear it', () => {
    const { context, bed, bus, built } = weathered();
    assert.equal(context.nodes.length, built, 'a tick built a node');
    assert.ok(bus.inputs.some((node) => node.inputs.length > 0));
    bed.update(stormMixFor(undefined), 0, false, context.currentTime);
    context.advance(STORM.AWAY_S * 4);
    assert.ok(
      bus.inputs.every((node) => node.inputs.length === 0),
      'it is rendered with nobody in the storm'
    );
  });
});
