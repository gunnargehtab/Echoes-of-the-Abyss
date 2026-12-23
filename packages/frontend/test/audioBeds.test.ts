/**
 * What sounds without being asked: the water, the residue, the plant and the
 * partials — docs/audio-direction.md §4, §6, §9 and §10, at the nodes.
 *
 * How loud any of it is, tools/audio-meter reads off rendered audio. What can be
 * held here is where it is, what it follows, when it lands and what it costs.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Biome, EchoMarkKind, SIM } from '@echoes/shared';
import {
  HeadlessAudioContext,
  StubBiquadFilterNode,
  StubBufferSourceNode,
  StubOscillatorNode,
  StubStereoPannerNode,
  type StubGainNode,
} from './support/headlessAudio.ts';
import { Glass, GLASS_HARMONICS, GLASS_TAIL } from '../src/audio/glass.ts';
import { Layer, atAudioTime } from '../src/audio/layer.ts';
import { GROAN, MarkBed, VOICING, groanAt } from '../src/audio/markBed.ts';
import { NOISE_S, ensureNoiseBuffer } from '../src/audio/noise.ts';
import { selfMixFor } from '../src/audio/selfNoise.ts';
import { SelfBed } from '../src/audio/selfVoice.ts';
import { BED_HZ, TUNED, TunedBed, tunedMixFor } from '../src/audio/tunedBed.ts';
import { WATER, WaterBed, waterMixFor } from '../src/audio/waterBed.ts';

const TICK_S = 1 / SIM.ECHO_HZ;
const BIOMES = Object.keys(WATER).map((key) => Number(key) as Biome);

function rig() {
  const context = new HeadlessAudioContext();
  const bus = context.createGain();
  bus.connect(context.destination);
  return {
    context,
    ctx: context as unknown as AudioContext,
    bus,
    out: bus as unknown as AudioNode,
  };
}

/** All of the ground around the ear one biome. */
function only(biome: Biome): number[] {
  return BIOMES.map((each) => (each === biome ? 1 : 0));
}

describe('a layer is rendered while it can be heard (#2229)', () => {
  it('joins the mix with its level and leaves it once the fade is over', () => {
    const { context, ctx, bus, out } = rig();
    const layer = new Layer(ctx, out);
    assert.equal(bus.inputs.length, 0, 'a silent layer costs what a loud one does');
    layer.aim(0.5, 0, 0.1);
    assert.equal(bus.inputs.length, 1);
    context.advance(1);
    layer.aim(0, context.currentTime, 0.1);
    assert.equal(bus.inputs.length, 1, 'cut with the fade still to come, which is a click');
    context.advance(1);
    assert.equal(bus.inputs.length, 0);
    assert.equal(layer.rendered, false);
  });

  it('is not cut by the end of a fade it has since come back from', () => {
    const { context, ctx, bus, out } = rig();
    const layer = new Layer(ctx, out);
    layer.aim(1, 0, 0.1);
    layer.aim(0, 0, 0.1);
    context.advance(0.5);
    layer.aim(1, context.currentTime, 0.1);
    layer.aim(0, context.currentTime, 0.1);
    context.advance(0.5);
    assert.equal(bus.inputs.length, 1, 'the first fade’s end cut the second short');
    context.advance(0.5);
    assert.equal(bus.inputs.length, 0);
  });

  it('waits for the audio clock, which a hidden tab stops', async () => {
    const { context, ctx } = rig();
    let rung = 0;
    atAudioTime(ctx, 2, () => rung++);
    context.advance(1);
    await context.suspend();
    context.advance(60);
    assert.equal(rung, 0, 'a minute behind a hidden tab ended a fade nobody had heard');
    await context.resume();
    context.advance(1.1);
    assert.equal(rung, 1);
  });

  it('renders the waters in earshot and none of the others', () => {
    const { context, ctx, bus, out } = rig();
    const bed = new WaterBed(ctx, out);
    bed.update(waterMixFor(only(Biome.OpenWater)), 0);
    assert.equal(bus.inputs.length, 1, 'open water, and five oceans that are not here');
    bed.update(waterMixFor(only(Biome.KelpForest)), 0);
    assert.equal(bus.inputs.length, 2, 'the crossing has both');
    context.advance(20);
    assert.equal(bus.inputs.length, 1);
    new MarkBed(ctx, out).update(new Map(), context.currentTime);
    assert.equal(bus.inputs.length, 1, 'residue nobody has found');
  });
});

describe('the water itself (§9)', () => {
  it('has a voice in every biome', () => {
    for (const biome of BIOMES) {
      const mix = waterMixFor(only(biome));
      assert.ok(mix[biome]! > 0, `${Biome[biome]} is digital silence`);
      assert.equal(mix.filter((level) => level > 0).length, 1);
    }
  });

  it('roars 12 dB over open water in a vent, which §9 pins', () => {
    const open = waterMixFor(only(Biome.OpenWater))[Biome.OpenWater]!;
    const vent = waterMixFor(only(Biome.ThermalVein))[Biome.ThermalVein]!;
    assert.ok(Math.abs(20 * Math.log10(vent / open) - 12) < 1e-6);
  });

  it('holds its power across a boundary, so a crossing is not a dip', () => {
    const power = (shares: number[]): number =>
      waterMixFor(shares).reduce((sum, level, biome) => {
        const alone = waterMixFor(only(biome as Biome))[biome]!;
        return sum + (level / alone) ** 2;
      }, 0);
    for (const open of [0, 0.1, 0.5, 0.9, 1]) {
      const shares = BIOMES.map((each) =>
        each === Biome.OpenWater ? open : each === Biome.AbyssalTrench ? 1 - open : 0
      );
      assert.ok(Math.abs(power(shares) - 1) < 1e-9);
    }
  });

  it('stays out of the contacts’ band, and has a side for each ear', () => {
    const { context, ctx, bus, out } = rig();
    new WaterBed(ctx, out).update(
      BIOMES.map(() => 1),
      0
    );
    // The last filter in front of each water's level is the floor under it.
    for (const level of bus.inputs) {
      const floor = level.inputs.find(
        (node): node is StubBiquadFilterNode =>
          node instanceof StubBiquadFilterNode && node.type === 'highpass'
      );
      assert.ok(floor !== undefined, 'a water with nothing under it');
      assert.ok(floor.frequency.value > 160, `${floor.frequency.value} Hz is a contact’s`);
    }
    const sides = context.nodes.filter(
      (node): node is StubStereoPannerNode => node instanceof StubStereoPannerNode
    );
    assert.deepEqual(sides.map((side) => side.pan.value).sort(), [-1, 1]);
    const offsets = sides.map((side) => (side.inputs[0] as StubBufferSourceNode).startedOffset);
    assert.notEqual(offsets[0], offsets[1], 'one noise in both ears is a sound in the middle');
  });

  it('is made of noise too long to hear come round', () => {
    // One second of it repeated for ever was a pulse at 1 Hz, and a steady pulse
    // is the beat §8 reserves to the Consortium.
    const { ctx } = rig();
    assert.ok(NOISE_S >= 8);
    assert.equal(ensureNoiseBuffer(ctx)!.duration, NOISE_S);
    assert.equal(ensureNoiseBuffer(ctx), ensureNoiseBuffer(ctx), 'filled once a context');
  });
});

describe('the residue (§6)', () => {
  it('keeps every note it has inside the band', () => {
    for (const [kind, voicing] of Object.entries(VOICING)) {
      for (const hz of [...voicing.ringsHz, voicing.centreHz]) {
        assert.ok(hz >= 160 && hz <= 800, `${EchoMarkKind[Number(kind)]}: ${hz} Hz`);
      }
    }
  });

  it('groans downward, for as long as it lasts, and is never heard to start again', () => {
    // §6: "slow settling groan, descending", over three minutes. It had not moved.
    for (let note = 0; note < GROAN.NOTES; note++) {
      let last = groanAt(note, 0);
      for (let t = TICK_S; t < 180; t += TICK_S) {
        const here = groanAt(note, t);
        assert.ok(here.hz >= GROAN.FOOT_HZ - 1e-9 && here.hz <= GROAN.TOP_HZ + 1e-9);
        // The one place it rises is where the note is silent.
        if (here.hz > last.hz) assert.ok(here.level < 0.01, `note ${note} jumped at ${here.level}`);
        last = here;
      }
    }
    // And whichever note is loudest, there is always one.
    for (let t = 0; t < GROAN.FALL_S; t += 0.5) {
      const loudest = Math.max(
        ...Array.from({ length: GROAN.NOTES }, (_, note) => groanAt(note, t).level)
      );
      assert.ok(loudest > 0.7, `nothing is groaning at ${t} s`);
    }
  });

  it('arrives too slowly to be an event', () => {
    const { ctx, bus, out } = rig();
    const bed = new MarkBed(ctx, out);
    bed.update(new Map([[EchoMarkKind.Battle, 3]]), 0);
    const level = bus.inputs[0] as StubGainNode;
    assert.ok(
      level.gain.writes.every((write) => write.method === 'setTargetAtTime'),
      '§6: no transients'
    );
    assert.ok(level.gain.writes.at(-1)!.timeConstant! > 0.5);
  });
});

describe('the plant keeps its own time (§4)', () => {
  it('strikes at the rate its band is written at, whatever tick it is asked on', () => {
    // Struck when a tick noticed, 2.2 Hz rendered as 1.67 and 3.4 as 2.5: the
    // machine ran at a rate of the snapshot's.
    for (const sig of [55, 90]) {
      const { context, ctx, out } = rig();
      const from = context.nodes.length;
      const bed = new SelfBed(ctx, out);
      const mix = selfMixFor(sig, false);
      for (let i = 0; i < 60; i++) {
        bed.update(mix, context.currentTime);
        context.advance(TICK_S * (0.8 + (i % 5) * 0.1));
      }
      // The strokes are the one gain that is taken up and back to nothing.
      const stroke = context.nodes
        .slice(from)
        .filter((node): node is StubGainNode => node.kind === 'GainNode')
        .find((node) => node.gain.writes.filter((w) => w.value === mix.layers.stroke).length > 5)!;
      const struck = stroke.gain.writes
        .filter((write) => write.value === mix.layers.stroke)
        .map((write) => write.at);
      for (let i = 1; i < struck.length; i++) {
        const gap = struck[i]! - struck[i - 1]!;
        assert.ok(Math.abs(gap - 1 / mix.rateHz) < 1e-9, `SIG ${sig}: ${gap} s between strokes`);
      }
    }
  });
});

describe('the crystal (§9)', () => {
  it('has unrest at its sides and none in the middle, so only a failing line beats', () => {
    // A whole line is a still fifth over the canyon's. While the canyon's swayed,
    // the two beat as deeply as a failing one does, and the warning meant nothing.
    const { context, ctx, out } = rig();
    const bed = new TunedBed(ctx, out);
    const line = { pan: 0, rangeM: 200, hpFraction: 1 };
    bed.update(tunedMixFor({ crystal: 1, riseM: 0, corridor: line }), 0);
    const sounding = context.nodes.filter(
      (node): node is StubOscillatorNode =>
        node instanceof StubOscillatorNode && node.reaches(context.destination)
    );
    const fifths = sounding.filter((osc) => osc.frequency.value === BED_HZ.fifth);
    const wanders = (osc: StubOscillatorNode): boolean =>
      context.nodes.some((node) => node.modulates.has(osc.detune));
    const still = fifths.filter((osc) => !wanders(osc));
    assert.equal(still.length, 2, 'the canyon’s fifth and the line’s own, both still');
    for (const osc of fifths.filter(wanders)) {
      const share = osc.outputs[0] as StubGainNode;
      assert.equal(share.gain.value, TUNED.SIDE_LEVEL, 'the unrest is as loud as the note');
      assert.ok(TUNED.SIDE_LEVEL < 0.5);
    }
  });

  it('gives a failing line the note it is failing, in any water', () => {
    // Off crystal, which is most water, the flat had nothing to be flat against.
    const failing = { pan: 0, rangeM: 0, hpFraction: 0.2 };
    const open = tunedMixFor({ crystal: 0, riseM: 0, corridor: failing });
    assert.ok(open.corridorTrue > 0 && open.flatCents > 0);
    const whole = tunedMixFor({ crystal: 0, riseM: 0, corridor: { ...failing, hpFraction: 1 } });
    assert.equal(whole.corridorTrue, 0, 'a whole line has nothing to say');
  });
});

describe('a partial, and the space it hangs in (§10)', () => {
  it('is sounded near its time and not when it is asked for', () => {
    const { context, ctx, out } = rig();
    const glass = new Glass(ctx);
    const before = context.createdCount;
    for (let i = 0; i < 40; i++) {
      glass.play(out, { hz: 1174.7, peak: 0.05, at: i, seconds: 2 });
    }
    assert.equal(context.createdCount, before, 'forty seconds of oscillators, built at once');
    glass.pump(0, 6);
    assert.equal(glass.size, 6 * (1 + GLASS_TAIL.length));
    context.advance(20);
    assert.equal(glass.size, 0, 'and let go of as they end');
    const spent = context.nodes.filter((node) => node instanceof StubOscillatorNode);
    assert.ok(
      spent.every((node) => node.outputs.length === 0),
      'an oscillator that has ended is still wired in'
    );
    // A timer throttled for ten seconds has missed what was due in them.
    glass.pump(20, 26);
    const late = context.nodes.filter(
      (node) => node instanceof StubOscillatorNode && node.startedAt! < 20 && node.startedAt! > 6
    );
    assert.equal(late.length, 0, 'a partial was started in the middle of its own rise');
  });

  it('leaves its tail to both sides alike, and its twelfth out', () => {
    // The twelfth over a D is the Fields' A, two octaves up.
    assert.equal(GLASS_HARMONICS[2], 0);
    assert.equal(
      GLASS_TAIL.reduce((sum, copy) => sum + copy.pan, 0),
      0,
      'a pan is a bearing'
    );
  });
});
