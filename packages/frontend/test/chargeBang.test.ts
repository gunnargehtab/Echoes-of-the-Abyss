/**
 * An own mine or depth charge going off, at the nodes (#2512) — docs/audio-direction.md §4,
 * "Your own charge going off".
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HIGH_GRAPHICS } from '@echoes/shared';
import {
  HeadlessAudioContext,
  type StubBiquadFilterNode,
  type StubBufferSourceNode,
  type StubGainNode,
  type StubStereoPannerNode,
} from './support/headlessAudio.ts';
import { bangLevelFor, playBang } from '../src/audio/chargeBang.ts';

const AT = 2;

function struck(near: number, pan = 0) {
  const context = new HeadlessAudioContext();
  const bus = context.createGain();
  bus.connect(context.destination);
  const from = context.nodes.length;
  playBang(context as unknown as AudioContext, bus as unknown as AudioNode, AT, pan, near);
  const made = <T>(kind: string): T[] =>
    context.nodes.slice(from).filter((node) => node.kind === kind) as unknown as T[];
  /** When each part begins, seconds after the bang, and how hard it is struck. */
  const parts = made<StubBufferSourceNode>('AudioBufferSourceNode').map((noise) => {
    const filter = noise.outputs[0] as unknown as StubBiquadFilterNode;
    const level = filter.outputs[0] as unknown as StubGainNode;
    return {
      lagS: noise.startedAt! - AT,
      hz: filter.frequency.value,
      peak: Math.max(...level.gain.writes.map((write) => write.value)),
    };
  });
  return { made, parts };
}

describe('an own charge going off (§4)', () => {
  it('slides neither up nor down, and has no note in it', () => {
    const { made } = struck(1);
    assert.equal(made('OscillatorNode').length, 0);
    for (const { frequency } of made<StubBiquadFilterNode>('BiquadFilterNode')) {
      const heard = new Set(frequency.writes.map((write) => write.value));
      assert.ok(heard.size <= 1, `a part of it slides: ${[...heard]}`);
    }
  });

  it('thuds when the gas in the picture falls in, each time softer and never lower', () => {
    const [first, second] = HIGH_GRAPHICS.BLAST.GAS.SWELLS_S;
    const { parts } = struck(1);
    const gas = [0, first, first + second].map((lagS) => {
      const low = parts.filter((part) => Math.abs(part.lagS - lagS) < 1e-9 && part.hz < 300);
      assert.equal(low.length, 1, `${low.length} parts of the gas ${lagS} s in`);
      return low[0]!;
    });
    assert.ok(gas[0]!.peak > gas[1]!.peak && gas[1]!.peak > gas[2]!.peak, 'it grew as it died');
    assert.equal(new Set(gas.map(({ hz }) => hz)).size, 1, 'the thuds climb or fall');
    // Two waits the same would be a beat, which is the Consortium's (§8).
    assert.ok(first - second > 0.1, `${first} s and then ${second} s`);
  });

  it('is on its own side, and duller and quieter the farther off, but never by half', () => {
    const [beside, off, gone] = [struck(1, -0.6), struck(0.5, 0.4), struck(0)];
    const side = [beside, off].map(
      ({ made }) => made<StubStereoPannerNode>('StereoPannerNode')[0]!.pan.value
    );
    assert.deepEqual(side, [-0.6, 0.4]);
    const opensTo = [beside, off, gone].map(
      ({ made }) => made<StubBiquadFilterNode>('BiquadFilterNode')[0]!.frequency.value
    );
    assert.ok(opensTo[0]! > opensTo[1]! && opensTo[1]! > opensTo[2]!, `${opensTo}`);
    // The water between may take the crack and not the thuds, which are what is left.
    const thud = gone.parts[2]!.hz;
    assert.ok(opensTo[2]! > 2 * thud, `opens to ${opensTo[2]} Hz over a thud at ${thud}`);
    const levels = [1, 0.5, 0].map((near) => bangLevelFor({ near }));
    assert.ok(levels[0] === 1 && levels[0] > levels[1]! && levels[1]! > levels[2]!, `${levels}`);
    // §4's half is of what is heard, and the water takes 3 dB more out of the far one than
    // its level does (`tools/audio-meter`: `cue:bang`, `cue:bang-far`).
    const water = 10 ** (-3 / 20);
    assert.ok(levels[2]! * water > 0.5, `${levels[2]! * water} of it is left`);
  });
});
