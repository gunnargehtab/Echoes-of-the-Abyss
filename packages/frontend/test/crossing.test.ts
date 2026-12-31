/**
 * The hull in hand crossing the layer, at the nodes (#2463) — docs/audio-direction.md §9,
 * "Crossing the layer".
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  HeadlessAudioContext,
  type StubBiquadFilterNode,
  type StubBufferSourceNode,
  type StubGainNode,
  type StubStereoPannerNode,
} from './support/headlessAudio.ts';
import { CROSSING_FLOOR_HZ, playCrossing } from '../src/audio/crossing.ts';

const AT = 2;

function whoomp() {
  const context = new HeadlessAudioContext();
  const bus = context.createGain();
  bus.connect(context.destination);
  const from = context.nodes.length;
  playCrossing(context as unknown as AudioContext, bus as unknown as AudioNode, AT);
  const nodes = context.nodes.slice(from);
  const parts = nodes
    .filter((node) => node.kind === 'AudioBufferSourceNode')
    .map((node) => {
      const noise = node as unknown as StubBufferSourceNode;
      const filter = noise.outputs[0] as unknown as StubBiquadFilterNode;
      const level = filter.outputs[0] as unknown as StubGainNode;
      const floor = level.outputs[0] as unknown as StubBiquadFilterNode;
      const ear = floor.outputs[0] as unknown as StubStereoPannerNode;
      const { writes } = level.gain;
      const peak = Math.max(...writes.map(({ value }) => value));
      return {
        side: ear.pan.value,
        floor,
        hz: filter.frequency.writes.map(({ value }) => value),
        peak,
        fullS: writes.find(({ value }) => value === peak)!.at - AT,
      };
    });
  return { nodes, parts };
}

describe('the sound of crossing the layer (§9)', () => {
  it('slides neither up nor down, and has no note in it', () => {
    const { nodes, parts } = whoomp();
    assert.equal(nodes.filter((node) => node.kind === 'OscillatorNode').length, 0);
    assert.ok(parts.length > 0, 'the premise');
    for (const { hz } of parts) {
      assert.equal(new Set(hz).size, 1, `a part of it slides: ${hz}`);
    }
  });

  it('is cut where the contacts’ band ends, and not only centred over it (§10)', () => {
    assert.ok(CROSSING_FLOOR_HZ > 160, `cut under ${CROSSING_FLOOR_HZ} Hz`);
    for (const { floor } of whoomp().parts) {
      assert.equal(floor.type, 'highpass');
      assert.equal(floor.frequency.value, CROSSING_FLOOR_HZ);
    }
  });

  it('swells, where a blow is at its height at once', () => {
    for (const { fullS } of whoomp().parts) assert.ok(fullS > 0.1, `full in ${fullS} s`);
  });

  it('is as much in one ear as in the other, and no noise is in both', () => {
    const { parts } = whoomp();
    const [left, right] = [-1, 1].map((side) =>
      parts.filter((part) => part.side === side).map(({ hz, peak }) => [hz[0], peak])
    );
    assert.deepEqual(left, right);
    assert.equal(left!.length + right!.length, parts.length);
  });
});
