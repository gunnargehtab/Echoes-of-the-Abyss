/**
 * An eruption, at the nodes (#2234) — docs/audio-direction.md §4, "An eruption".
 *
 * `ventWatch.test.ts` holds which vents are said. How loud any of it comes out,
 * tools/audio-meter reads off rendered audio. This is what §4 puts in words: it swells,
 * it does not rise, it stops when the hull is clear, and where it is heard.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HAZARDS, HazardPhase, SIM } from '@echoes/shared';
import { HeadlessAudioContext } from './support/headlessAudio.ts';
import type {
  StubBiquadFilterNode,
  StubGainNode,
  StubStereoPannerNode,
} from './support/headlessAudio.ts';
import {
  BUBBLE_Q,
  STIR,
  StirBed,
  playEruption,
  stirMixFor,
  type StirInput,
} from '../src/audio/eruption.ts';

const TICK_S = 1 / SIM.ECHO_HZ;
const { WARNING_S } = HAZARDS.ERUPTION;
const vent = (phase: HazardPhase, progress: number): StirInput => ({
  phase,
  progress,
  pan: 0,
  news: false,
});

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

/** Every bubble placed so far: when, and what it rings at. */
function bubbles(made: <T>(kind: string) => T[]): { at: number; hz: number }[] {
  return made<StubBiquadFilterNode>('BiquadFilterNode')
    .filter((ring) => ring.Q.value === BUBBLE_Q)
    .flatMap((ring) =>
      (ring.inputs[0] as StubGainNode).gain.writes
        .filter((write) => write.value > 0)
        .map((write) => ({ at: write.at, hz: ring.frequency.value }))
    )
    .sort((a, b) => a.at - b.at);
}

describe('the stir, as a mix (§4)', () => {
  it('swells for as long as the ring closes, holds while it goes off, and subsides', () => {
    let last = 0;
    for (let i = 0; i <= 10; i++) {
      const { gain, rateHz } = stirMixFor(vent(HazardPhase.Warning, i / 10));
      assert.ok(gain > last, `it did not swell at ${i / 10}`);
      assert.ok(rateHz >= STIR.RATE_HZ[0] && rateHz <= STIR.RATE_HZ[1]);
      last = gain;
    }
    const { gain: full } = stirMixFor(vent(HazardPhase.Active, 0.5));
    assert.equal(full, last, 'the burst came in over a step');
    assert.ok(stirMixFor(vent(HazardPhase.Decay, 0.5)).gain < full);
    assert.equal(stirMixFor(vent(HazardPhase.Decay, 1)).gain, 0);
  });

  it('is nothing with nobody over a vent', () => {
    assert.equal(stirMixFor(undefined).gain, 0);
    assert.equal(stirMixFor(vent(HazardPhase.Dormant, 0)).gain, 0);
  });
});

describe('the stir, as it is made', () => {
  /** A whole warning, a tick at a time. */
  function warned() {
    const it = rig();
    const bed = new StirBed(it.ctx, it.out);
    const built = it.context.nodes.length;
    for (let i = 0; i < WARNING_S * SIM.ECHO_HZ; i++) {
      const mix = stirMixFor(vent(HazardPhase.Warning, (i * TICK_S) / WARNING_S));
      bed.update(mix, 0, i === 0, it.context.currentTime);
      it.context.advance(TICK_S);
    }
    return { ...it, bed, built };
  }

  it('grows by there being more of it, at pitches that never move', () => {
    // §4 owes the rising gesture to a crush cue. A swell that crept up in pitch with the
    // countdown is the first thing anybody would write here, and it would be that cue.
    const { made } = warned();
    for (const { frequency } of made<StubBiquadFilterNode>('BiquadFilterNode')) {
      assert.equal(frequency.writes.length, 0, 'a pitch in it slides');
    }
    const all = bubbles(made).filter(({ at }) => at > 1);
    const half = (from: number, to: number) => all.filter(({ at }) => at >= from && at < to);
    const [early, late] = [half(1, 11), half(WARNING_S - 10, WARNING_S)];
    assert.ok(late.length > early.length * 1.5, `${early.length}, then ${late.length}`);
    const middle = (some: typeof all): number =>
      some.reduce((sum, { hz }) => sum + Math.log2(hz), 0) / some.length;
    assert.ok(Math.abs(middle(late) - middle(early)) < 0.2, 'the whole of it creeps');
    for (const { hz } of all) assert.ok(hz > 160, `${hz} Hz is the contacts' (§10)`);
  });

  it('keeps no beat', () => {
    // A beat is the Consortium's (§8), and one that quickened would be a fuse.
    const { made } = warned();
    const at = bubbles(made).map((each) => each.at);
    const gaps = at.slice(1).map((each, i) => each - at[i]!);
    const mean = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
    const spread = Math.sqrt(gaps.reduce((sum, gap) => sum + (gap - mean) ** 2, 0) / gaps.length);
    assert.ok(spread / mean > 0.35, `gaps ${mean.toFixed(3)} s, spread ${spread.toFixed(3)}`);
  });

  it('breathes out where it is news, and only there', () => {
    const first = (news: boolean): number => {
      const { ctx, out, made } = rig();
      new StirBed(ctx, out).update(stirMixFor(vent(HazardPhase.Warning, 0)), 0, news, 0);
      return bubbles(made).filter(({ at }) => at < 0.3).length;
    };
    assert.ok(first(true) > 2 * first(false) + 2, `${first(true)} against ${first(false)}`);
  });

  it('builds nothing on a tick, and is rendered only while there is a hull to hear it', () => {
    const { context, bed, bus, built } = warned();
    // What marks the end of a fade is a source of one sample (`layer.ts`), and a tick
    // that only swells has no fade in it.
    assert.equal(context.nodes.length, built, 'a tick built a node');
    assert.ok(bus.inputs.some((node) => node.inputs.length > 0));
    bed.update(stirMixFor(undefined), 0, false, context.currentTime);
    context.advance(STIR.AWAY_S * 4);
    assert.ok(
      bus.inputs.every((node) => node.inputs.length === 0),
      'it is rendered with nobody over the vent'
    );
  });

  it('is on the side the vent is, and follows it', () => {
    const { ctx, out, made } = rig();
    const bed = new StirBed(ctx, out);
    const mix = stirMixFor(vent(HazardPhase.Warning, 0.5));
    for (const pan of [-0.7, 0.4]) {
      bed.update(mix, pan, false, 0);
      const [panner] = made<StubStereoPannerNode>('StereoPannerNode');
      assert.equal(panner!.pan.writes.at(-1)!.value, pan);
    }
  });
});

describe('the burst (§4)', () => {
  const struck = (near: number, caught: boolean) => {
    const { ctx, out, made } = rig();
    playEruption(ctx, out, 2, 0.3, near, caught);
    const peaks = made<StubGainNode>('GainNode').map(({ gain }) =>
      Math.max(...gain.writes.map((write) => write.value))
    );
    return { made, loud: Math.max(...peaks) };
  };

  it('slides neither up nor down, and has no note in it', () => {
    const { made } = struck(1, true);
    assert.equal(made('OscillatorNode').length, 0);
    for (const { frequency } of made<StubBiquadFilterNode>('BiquadFilterNode')) {
      const heard = new Set(frequency.writes.map((write) => write.value));
      assert.ok(heard.size <= 1, `a part of it slides: ${[...heard]}`);
    }
  });

  it('is whole under a hull wherever the player is looking, and weather anywhere else', () => {
    const whole = struck(1, true).loud;
    assert.equal(struck(0, true).loud, whole, 'a hull off the screen was told less of it');
    const beside = struck(1, false).loud;
    assert.ok(beside <= whole / 2 + 1e-9, 'weather as loud as a hull being lost to it');
    assert.ok(struck(0.3, false).loud < beside);
  });
});
