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
import type { StubGainNode, StubOscillatorNode } from './support/headlessAudio.ts';
import { EXPOSURE_TAIL_S, playExposure, playOwnGuns } from '../src/audio/selfVoice.ts';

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
});
