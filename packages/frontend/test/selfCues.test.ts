/**
 * What the player's own cues are made of — docs/audio-direction.md §5, at the nodes.
 *
 * `selfMix.test.ts` holds when each is sounded and how hard. How loud that comes out,
 * tools/audio-meter reads off rendered audio. This is the part of the recipe that §5
 * puts in words.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HeadlessAudioContext, StubBiquadFilterNode } from './support/headlessAudio.ts';
import type { StubAudioNode, StubGainNode, StubOscillatorNode } from './support/headlessAudio.ts';
import {
  EXPOSURE_TAIL_S,
  LOSS_S,
  playExposure,
  playLoss,
  playOwnGuns,
} from '../src/audio/selfVoice.ts';

function rig() {
  const context = new HeadlessAudioContext();
  const from = context.nodes.length;
  return {
    context,
    ctx: context as unknown as AudioContext,
    out: context.destination as unknown as AudioNode,
    made: <T>(kind: string): T[] =>
      context.nodes.slice(from).filter((node) => node.kind === kind) as unknown as T[],
  };
}

describe('the player’s own cues, as they are made (§5)', () => {
  it('puts a crack at the front of a gun, and nothing over the plant behind it', () => {
    // A contact's thump is low, round and short as well. What it has not got is this.
    const { ctx, out, made } = rig();
    playOwnGuns(ctx, out, 1, 1);
    const [air] = made<StubBiquadFilterNode>('BiquadFilterNode');
    const [opens, shuts] = air!.frequency.writes;
    assert.ok(opens!.at === 1 && opens!.value > 4000, `it opens at ${opens!.value} Hz`);
    assert.ok(shuts!.at <= 1.15 && shuts!.value < 300, `and is still open at ${shuts!.at} s`);
  });

  it('strikes hard, and rings low for the two seconds after', () => {
    // The mix comes back up through the tail (`selfMixer.ts`, STRUCK_S), so there has to
    // be one for it to come up through.
    const { context, ctx, out, made } = rig();
    playExposure(ctx, out, 0, 0);
    const lowest = made<StubOscillatorNode>('OscillatorNode').reduce((low, osc) =>
      osc.frequency.writes.at(-1)!.value < low.frequency.writes.at(-1)!.value ? osc : low
    );
    const { gain } = lowest.outputs[0] as StubGainNode;
    const peak = Math.max(...gain.writes.map((write) => write.value));
    const under = (seconds: number): number => {
      context.advance(seconds - context.currentTime);
      return 20 * Math.log10(peak / gain.value);
    };
    assert.ok(under(1) < 16, 'gone a second in, with the rest of the mix still coming back');
    assert.ok(under(EXPOSURE_TAIL_S) > 24, 'and going on after it');
  });

  it('says a loss as steel, and as neither up nor down (§4)', () => {
    // Falling is the Lid's, and rising is owed to a crush cue. No two are alike, so
    // it is asked of several.
    const pitches = new Set<number>();
    for (const at of [3, 7.7, 41.2, 512.9]) {
      const { ctx, out, made } = rig();
      playLoss(ctx, out, at);
      assert.equal(made('OscillatorNode').length, 0, 'nothing in it is a note');
      const steel = made<StubBiquadFilterNode>('BiquadFilterNode');
      for (const { frequency } of steel) {
        const heard = new Set(frequency.writes.map((write) => write.value));
        assert.ok(heard.size <= 1, `a frame that slides: ${[...heard]}`);
      }
      // And they do not go in order, which would be the same thing in steps. Rank by
      // rank: how high a part is says nothing about how late it is.
      const parts = steel
        .filter((each) => each.Q.value > 2)
        .flatMap((each) => {
          const { writes } = (each.inputs[0] as StubGainNode).gain;
          const creases = writes.filter((write) => write.value > 0).map((write) => write.at);
          return creases
            .filter((when, i) => i === 0 || when - creases[i - 1]! > 0.12)
            .map((when) => ({ when, hz: each.frequency.value }));
        })
        .sort((a, b) => a.when - b.when);
      assert.ok(parts.length > 8, `${parts.length} rings in it`);
      let trend = 0;
      let pairs = 0;
      for (const [i, a] of parts.entries()) {
        for (const b of parts.slice(i + 1)) {
          if (b.when === a.when) continue;
          trend += Math.sign(b.hz - a.hz);
          pairs++;
        }
      }
      assert.ok(Math.abs(trend) / pairs < 0.15, `it leans one way: ${trend} of ${pairs}`);
      pitches.add(parts[0]!.hz);

      // The mix stands back for LOSS_S, and is not to come up over the end of it.
      const over = made<StubGainNode>('GainNode')
        .flatMap(({ gain }) => gain.writes)
        .map((write) => write.at + 3 * (write.timeConstant ?? 0));
      assert.ok(Math.max(...over) <= at + LOSS_S, `over ${Math.max(...over) - at} s in`);
    }
    assert.equal(pitches.size, 4, 'and no two alike');
  });

  it('folds every part of a loss its own way, small creases first and the last the hardest', () => {
    // Seven parts folded alike were heard as one drum struck seven times.
    const { ctx, out, made } = rig();
    playLoss(ctx, out, 41.2);
    const parts = made<StubGainNode>('GainNode').flatMap(({ gain }) => {
      const creases = gain.writes.filter((write) => write.value > 0 && write.timeConstant);
      return creases.reduce<(typeof creases)[]>((parts, crease) => {
        const part = parts.at(-1);
        if (part === undefined || crease.at - part.at(-1)!.at > 0.12) parts.push([crease]);
        else part.push(crease);
        return parts;
      }, []);
    });
    assert.equal(parts.length, 7);
    for (const part of parts) {
      const hard = part.map((crease) => crease.value);
      assert.ok(part.length > 5, `${part.length} creases is a knock`);
      assert.equal(Math.max(...hard), hard.at(-1), 'it lets go before the end of it');
    }
    const patterns = parts.map((part) =>
      part.map(({ at }) => (at - part[0]!.at).toFixed(3)).join()
    );
    assert.equal(new Set(patterns).size, 7, 'two parts folded alike');
  });

  it('is as loud on a device at 96 kHz, where noise is thinner and a push is not', () => {
    const loud = (sampleRate: number): number[] => {
      const { context, ctx, out, made } = rig();
      Object.defineProperty(context, 'sampleRate', { value: sampleRate });
      playLoss(ctx, out, 3);
      return made<StubAudioNode>('AudioBufferSourceNode').map((noise) => {
        let node = noise.outputs[0]!;
        while (node.kind !== 'GainNode') node = node.outputs[0]!;
        const { gain } = node as StubGainNode;
        return Math.max(gain.value, ...gain.writes.map((write) => write.value));
      });
    };
    const [at48, at96] = [loud(48_000), loud(96_000)];
    assert.equal(at48.length, 2, 'the plate tearing, and the air');
    for (const [i, level] of at48.entries()) {
      assert.ok(Math.abs(at96[i]! / level - Math.SQRT2) < 1e-6, `${at96[i]} against ${level}`);
    }
  });
});
