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
  StubAudioNode,
  StubBiquadFilterNode,
  StubGainNode,
  StubStereoPannerNode,
} from './support/headlessAudio.ts';
import {
  BUBBLE_Q,
  STIR,
  StirBed,
  burstLevelFor,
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

/** Every bubble placed so far: when, and what it was set to ring at. */
function bubbles(made: <T>(kind: string) => T[]): { at: number; hz: number }[] {
  return made<StubBiquadFilterNode>('BiquadFilterNode')
    .filter((ring) => ring.Q.value === BUBBLE_Q)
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

  it('grows by there being more of it, and no higher', () => {
    // §4 owes the rising gesture to a crush cue. A swell that crept up in pitch with the
    // countdown is the first thing anybody would write here, and it would be that cue.
    const { made } = warned();
    const struck = new Set(bubbles(made).map(({ at }) => at));
    for (const { frequency } of made<StubBiquadFilterNode>('BiquadFilterNode')) {
      for (const { method, at } of frequency.writes) {
        assert.equal(method, 'setValueAtTime', 'a pitch in it slides');
        assert.ok(struck.has(at), 'a bubble changed pitch as it rang');
      }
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

  it('plays no tune: no size of bubble comes round again', () => {
    // At seven fixed ones a warning was seven notes in no order, and that is a tune.
    const { made } = warned();
    const cents = bubbles(made).map(({ hz }) => Math.round(1200 * Math.log2(hz / 220)));
    assert.ok(cents.length > 250, `${cents.length} bubbles in a warning`);
    // By the quarter-tone: the share of them on the commonest five of some fifty.
    const often = new Map<number, number>();
    for (const cent of cents) {
      const step = Math.round(cent / 50);
      often.set(step, (often.get(step) ?? 0) + 1);
    }
    const [...counts] = often.values();
    const top = counts.sort((a, b) => b - a).slice(0, 5);
    const share = top.reduce((sum, count) => sum + count, 0) / cents.length;
    assert.ok(share < 0.3, `${Math.round(share * 100)}% of them on five pitches`);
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

  it('takes one size of breath, however late a hull sails in', () => {
    const breath = (progress: number, phase = HazardPhase.Warning): number => {
      const { ctx, out, made } = rig();
      const mix = stirMixFor(vent(phase, progress));
      new StirBed(ctx, out).update(mix, 0, true, 0);
      const pushed = made<StubGainNode>('GainNode').flatMap(({ gain }) =>
        gain.writes.filter(({ at, value }) => at < 0.1 && value > 0 && value !== mix.gain)
      );
      return mix.gain * Math.max(...pushed.map(({ value }) => value));
    };
    assert.ok(Math.abs(breath(0.96) / breath(0) - 1) < 0.02, 'it was told louder for being late');
    // Of a vent that has all but subsided there is next to nothing left to tell.
    const last = breath(0.99, HazardPhase.Decay);
    assert.ok(last < breath(0) / 10, `${last}, for the end of it`);
  });

  it('comes in at once, though the page was held up and reads two snapshots together', () => {
    const { ctx, out, made } = rig();
    const bed = new StirBed(ctx, out);
    bed.update(stirMixFor(vent(HazardPhase.Warning, 0)), 0, true, 0);
    bed.update(stirMixFor(vent(HazardPhase.Warning, 0.008)), 0, false, 0.001);
    const level = made<StubGainNode>('GainNode').find(({ gain }) =>
      gain.writes.some(({ value }) => value > 1)
    )!;
    for (const { timeConstant } of level.gain.writes) {
      assert.ok(timeConstant! < 0.05, `the second shut the first one down over ${timeConstant} s`);
    }
  });

  it('goes on through a stall, since stopping is the all-clear', () => {
    const { context, ctx, out, made } = rig();
    const bed = new StirBed(ctx, out);
    for (let i = 0; i < 10; i++) {
      bed.update(stirMixFor(vent(HazardPhase.Warning, 0.3)), 0, i === 0, context.currentTime);
      context.advance(TICK_S);
    }
    const last = context.currentTime - TICK_S;
    assert.ok(bubbles(made).at(-1)!.at > last + 1, 'a page held up for a second said it was over');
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

  it('is as loud on a device at 96 kHz, where the noise in it is thinner', () => {
    const first = (sampleRate: number): number[] => {
      const { context, ctx, out, made } = rig();
      Object.defineProperty(context, 'sampleRate', { value: sampleRate });
      new StirBed(ctx, out);
      return made<StubAudioNode>('AudioBufferSourceNode').flatMap(({ outputs }) =>
        outputs.map((node) => {
          while (node.kind !== 'GainNode') node = node.outputs[0]!;
          return (node as StubGainNode).gain.value;
        })
      );
    };
    const [at48, at96] = [first(48_000), first(96_000)];
    assert.equal(at48.length, 3, 'in the bubbles, in the simmer, and what turns that over');
    for (const [i, gain] of at48.entries()) {
      assert.ok(Math.abs(at96[i]! / gain - Math.SQRT2) < 1e-6, `${at96[i]} against ${gain}`);
    }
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
  const struck = (near: number, caught: boolean, sampleRate = 48_000) => {
    const { context, ctx, out, made } = rig();
    Object.defineProperty(context, 'sampleRate', { value: sampleRate });
    playEruption(ctx, out, 2, 0.3, caught ? 1 : near, burstLevelFor({ pan: 0, near, caught }, 1));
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

  it('is as loud on a device at 96 kHz, being noise and nothing else', () => {
    const { loud } = struck(1, true);
    assert.ok(Math.abs(struck(1, true, 96_000).loud / loud - Math.SQRT2) < 1e-6);
  });
});
