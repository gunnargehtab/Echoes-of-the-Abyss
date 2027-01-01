/**
 * A contact on the far side of the thermocline — docs/audio-direction.md §9, "Crossing the
 * layer" (#2527).
 *
 * §9's table gives the boundary a heavy low-pass, and until #2527 no voice had one. Which
 * contacts are across it is the renderer's to say (`rendererSmoke.test.ts`). Held here is what
 * a voice does when it is told, in every water, at every tier and from 0 to 9,000 m.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isDeepStrictEqual } from 'node:util';
import { Biome, Faction, ResolutionTier, SIM, THERMOCLINE } from '@echoes/shared';
import {
  HeadlessAudioContext,
  StubAudioParam,
  StubBiquadFilterNode,
  StubOscillatorNode,
  type StubAudioNode,
} from './support/headlessAudio.ts';
import { ContactVoice, type VoiceInputs } from '../src/audio/contactVoice.ts';

const TICK_S = 1 / SIM.ECHO_HZ;
const { Contact, Bearing, Classification, Track } = ResolutionTier;
const BIOMES = Object.values(Biome).filter((each): each is Biome => typeof each === 'number');
const RANGES_M = [0, 300, 900, 1800, 3600, 9000];

/**
 * One voice, and every node it is made of. Two rigs draw the same waits. Many may share a
 * context, whose noise is most of what one costs.
 */
function rig(context = new HeadlessAudioContext()) {
  const bus = context.createGain();
  const from = context.nodes.length;
  const voice = new ContactVoice(
    context as unknown as AudioContext,
    bus as unknown as AudioNode,
    0.3
  );
  const nodes = context.nodes.slice(from);
  const osc = nodes.find((node): node is StubOscillatorNode => node instanceof StubOscillatorNode)!;
  // What its thump comes through, by the graph: the one filter its oscillator reaches.
  const low = osc.outputs[0]!.outputs[0] as StubBiquadFilterNode;
  const tell = (over: Partial<VoiceInputs>): void => {
    const inputs = { tier: Track, biome: Biome.OpenWater, freshness: 1, rangeM: 900, ...over };
    voice.update({ bearing: 0.4, ...inputs }, context.currentTime);
    context.advance(TICK_S);
  };
  return { context, nodes, osc, low, tell };
}

const shared = new HeadlessAudioContext();

/** Where a contact's low-pass stands, Hz. */
function topOf(over: Partial<VoiceInputs>): number {
  const { low, tell } = rig(shared);
  tell(over);
  return low.frequency.target;
}

/** As low as anything takes it. */
const LOWEST_HZ = topOf({ rangeM: 1e7 });

describe('a contact across the thermocline (§9, #2527)', () => {
  it('is dulled by the layer’s own factor, in every water, near and far', () => {
    for (const biome of BIOMES) {
      for (const tier of [Classification, Track]) {
        for (const rangeM of RANGES_M) {
          const at = { biome, tier, rangeM };
          const here = topOf(at);
          const across = topOf({ ...at, across: true });
          const said = `${Biome[biome]}, Tier ${tier}, ${rangeM} m: ${here} Hz and ${across} Hz`;
          // Where the near side is at the bottom already there is no telling what it came from.
          if (here > LOWEST_HZ) {
            const asked = Math.max(LOWEST_HZ, here * THERMOCLINE.ACROSS);
            assert.ok(Math.abs(across - asked) < 1e-6, said);
          } else {
            assert.equal(across, LOWEST_HZ, said);
          }
          // A contact the layer has dulled is not one that has yet to be made out.
          const smudge = topOf({ ...at, tier: Bearing });
          assert.ok(across < smudge || smudge === LOWEST_HZ, `${said}, Tier 2 ${smudge} Hz`);
        }
      }
    }
  });

  it('keeps its thump whole: the low-pass stops over the last of its partials', () => {
    const { osc, tell } = rig();
    tell({ across: true });
    // As sharp as it lands, which is a third over where it settles.
    const set = osc.frequency.writes.filter(({ method }) => method !== 'cancel');
    const pitch = Math.max(...set.map(({ value }) => value));
    const highest = pitch * (osc.periodicWave!.imag.length - 1);
    assert.ok(LOWEST_HZ > highest, `${LOWEST_HZ} Hz over a partial at ${highest}`);
  });

  it('is dulled as whatever it is, where the families are on', () => {
    const is = { faction: Faction.Bathyarch };
    assert.equal(topOf({ ...is, across: true }), topOf(is) * THERMOCLINE.ACROSS);
  });

  it('says nothing under Tier 3, where no depth is sent, whatever it is told', () => {
    for (const tier of [Contact, Bearing]) {
      assert.equal(topOf({ tier, across: true }), topOf({ tier }), `Tier ${tier} told a depth`);
    }
  });

  it('goes dull and clears where it stands, with no sound of its own', () => {
    // The hull in hand crosses and comes back, or another is taken up on the other side.
    const still = rig();
    const moved = rig();
    for (let i = 0; i < 60; i++) {
      still.tell({});
      moved.tell(i >= 20 && i < 40 ? { across: true } : {});
    }
    assert.equal(moved.context.nodes.length, still.context.nodes.length, 'it built something');

    const written = (node: StubAudioNode): [string, unknown][] =>
      Object.entries(node).flatMap(([name, param]) =>
        param instanceof StubAudioParam ? [[`${node.kind}.${name}`, param.writes]] : []
      );
    const was = still.nodes.flatMap(written);
    const changed = new Set(
      moved.nodes
        .flatMap(written)
        .filter((each, i) => !isDeepStrictEqual(each, was[i]))
        .map(([name]) => name)
    );
    // Its own low-pass and its tail's (`tail.ts`). Neither its level nor when it thumps.
    assert.deepEqual([...changed], ['BiquadFilterNode.frequency']);

    // And by a glide: a step in a filter with a sound in it is a click.
    const turns = moved.low.frequency.writes.filter(
      ({ value }, i, all) => i > 0 && value !== all[i - 1]!.value
    );
    assert.deepEqual(
      turns.map(({ method }) => method),
      ['setTargetAtTime', 'setTargetAtTime']
    );
  });
});
