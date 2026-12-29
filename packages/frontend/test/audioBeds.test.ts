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
  StubDelayNode,
  StubOscillatorNode,
  StubStereoPannerNode,
  type StubGainNode,
} from './support/headlessAudio.ts';
import { COMPLAINT, ComplaintBed } from '../src/audio/complaintBed.ts';
import { Glass, GLASS_HARMONICS, GLASS_TAIL } from '../src/audio/glass.ts';
import { Layer, atAudioTime } from '../src/audio/layer.ts';
import {
  GROAN,
  MARK_CEILING,
  MarkBed,
  VOICING,
  groanAt,
  markLevels,
} from '../src/audio/markBed.ts';
import { NOISE_S, ensureNoiseBuffer } from '../src/audio/noise.ts';
import { NOBODYS } from '../src/audio/region.ts';
import { SELF_BANDS, selfMixFor } from '../src/audio/selfNoise.ts';
import { SelfBed } from '../src/audio/selfVoice.ts';
import { BED_HZ, TUNED, TunedBed, tunedMixFor } from '../src/audio/tunedBed.ts';
import { WATER, WATER_LEVEL, WaterBed, waterMixFor } from '../src/audio/waterBed.ts';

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

  it('goes no slower for being told to go again, and can be hurried', () => {
    // A bed is aimed on every tick, and each word restarting the fade would keep
    // it in the mix for good. The score is told to close faster, half way down.
    const { context, ctx, bus, out } = rig();
    const layer = new Layer(ctx, out);
    const level = () => (layer.level as unknown as StubGainNode).gain;
    layer.aim(1, 0, 0.1);
    layer.aim(0, 0, 1);
    const falling = level().writes.length;
    layer.aim(0, 0, 1);
    assert.equal(level().writes.length, falling);
    context.advance(0.5);
    layer.aim(0, context.currentTime, 0.1);
    assert.equal(level().writes.at(-1)!.timeConstant, 0.1);
    context.advance(1);
    assert.equal(bus.inputs.length, 0, 'it was still on the slower fade’s time');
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
    const [way] = bus.inputs;
    bed.update(waterMixFor(only(Biome.OpenWater)), NOBODYS, 0);
    assert.equal(way!.inputs.length, 1, 'open water, and five oceans that are not here');
    bed.update(waterMixFor(only(Biome.KelpForest)), NOBODYS, 0);
    assert.equal(way!.inputs.length, 2, 'the crossing has both');
    context.advance(20);
    assert.equal(way!.inputs.length, 1);
    new MarkBed(ctx, out).update(new Map(), context.currentTime);
    assert.deepEqual(bus.inputs, [way], 'residue nobody has found');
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

  it('takes a vent down to open water while somebody is speaking, and brings it back slowly', () => {
    // §13: "a line sits over the player's own noise and the water". Over a vent, to a
    // force running silent, one would be some 20 dB under it once its hail was done.
    const { ctx, bus, out } = rig();
    const bed = new WaterBed(ctx, out);
    const { gain } = bus.inputs[0] as StubGainNode;
    for (const biome of BIOMES) {
      const mix = waterMixFor(only(biome));
      bed.update(mix, NOBODYS, 0);
      bed.giveWay(true, 0);
      const stands = Math.hypot(...mix) * gain.target;
      assert.ok(stands <= WATER_LEVEL + 1e-9, `${Biome[biome]} stands over a voice`);
      assert.ok(gain.target === 1 || biome === Biome.ThermalVein, 'and what is under it is left');
    }
    // It goes on as the ear crosses into one, and the roar is no onset when it is back.
    bed.update(waterMixFor(only(Biome.ThermalVein)), NOBODYS, 1);
    bed.giveWay(true, 1);
    const away = gain.writes.at(-1)!;
    bed.giveWay(false, 2);
    const back = gain.writes.at(-1)!;
    assert.ok(away.value < 0.26 && back.value === 1);
    assert.ok(back.timeConstant! > 1 && away.timeConstant! < 0.2);
    const { length } = gain.writes;
    bed.giveWay(false, 3);
    assert.equal(gain.writes.length, length, 'and says nothing on a tick that changes nothing');
  });

  it('stays out of the contacts’ band, and has a side for each ear', () => {
    const { context, ctx, bus, out } = rig();
    new WaterBed(ctx, out).update(
      BIOMES.map(() => 1),
      NOBODYS,
      0
    );
    // The last filter in front of each water's level is the floor under it.
    const waters = bus.inputs[0]!.inputs;
    assert.equal(waters.length, BIOMES.length);
    for (const level of waters) {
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
    // The sea's noise, and the works' (`regionBed.ts`).
    assert.deepEqual(sides.map((side) => side.pan.value).sort(), [-1, -1, 1, 1]);
    const offsets = sides.map((side) => (side.inputs[0] as StubBufferSourceNode).startedOffset);
    assert.equal(new Set(offsets).size, 4, 'one noise in both ears is a sound in the middle');
  });

  it('stands the Fields’ comb on the notes the crystal rings at', () => {
    // One delay fed back into itself cannot be shorter than the block a browser
    // renders in: asked for 440 Hz it came round at 202, and 880 and 1,320 were
    // each in a trough of it. So every reflection is written out.
    const { context, ctx, bus, out } = rig();
    new WaterBed(ctx, out).update(waterMixFor(only(Biome.ResonanceField)), NOBODYS, 0);
    const taps = context.nodes.filter(
      (node): node is StubDelayNode => node instanceof StubDelayNode && node.reaches(bus)
    );
    assert.ok(taps.length >= 6);
    for (const tap of context.nodes.filter((node) => node instanceof StubDelayNode)) {
      assert.ok(!tap.outputs.some((next) => next.reaches(tap)), 'a delay that feeds itself');
    }
    const lets = (hz: number): number => {
      let [x, y] = [1, 0];
      for (const tap of taps) {
        const share = (tap.outputs[0] as StubGainNode).gain.value;
        const turn = 2 * Math.PI * hz * tap.delayTime.value;
        x += share * Math.cos(turn);
        y -= share * Math.sin(turn);
      }
      return Math.hypot(x, y);
    };
    for (const hz of [BED_HZ.root, BED_HZ.fifth]) {
      for (let off = 150; off <= 290; off += 20) {
        assert.ok(lets(hz) > 2 * lets(hz + off), `${hz} Hz stands no clearer than ${hz + off}`);
      }
    }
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

describe('ground that is coming down (§9, #2232)', () => {
  const LEVELS = [1, 2, 3] as const;

  it('is heard at one level at a time, and at none while the ground holds', () => {
    const { context, ctx, bus, out } = rig();
    const bed = new ComplaintBed(ctx, out);
    assert.equal(bus.inputs.length, 0, 'it is rendered in a mission with nothing failing');
    for (const level of LEVELS) {
      bed.update(level, context.currentTime);
      context.advance(20);
      assert.equal(bus.inputs.length, 1, `level ${level} over another`);
      const { gain } = bus.inputs[0] as StubGainNode;
      assert.ok(Math.abs(gain.value - COMPLAINT[level].level) < 1e-3);
    }
    bed.update(null, context.currentTime);
    context.advance(20);
    assert.equal(bus.inputs.length, 0);
  });

  it('climbs a register a level, by crossing and never by sliding', () => {
    // A rise means *rise* and a fall means *dive* (§4), and neither is true here.
    const lowest = LEVELS.map((level) => COMPLAINT[level].rock[0]![0]);
    assert.ok(lowest[1]! > 1.4 * lowest[0]! && lowest[2]! > 1.4 * lowest[1]!);
    const { context, ctx, out } = rig();
    const bed = new ComplaintBed(ctx, out);
    const pitched = context.nodes.flatMap((node) =>
      node instanceof StubOscillatorNode || node instanceof StubBiquadFilterNode
        ? [node.frequency]
        : []
    );
    for (const level of LEVELS) {
      bed.update(level, context.currentTime);
      context.advance(5);
    }
    assert.ok(pitched.length > 0);
    assert.ok(
      pitched.every((frequency) => frequency.writes.length === 0),
      'a pitch was moved from one place to another'
    );
  });

  it('stays out of the contacts’ band, and in both ears alike', () => {
    const { context, ctx, bus, out } = rig();
    const bed = new ComplaintBed(ctx, out);
    for (const level of LEVELS) {
      assert.ok(COMPLAINT[level].rock.every(([hz]) => hz > 160));
      bed.update(level, context.currentTime);
      const floor = bus.inputs.at(-1)!.inputs[0] as StubBiquadFilterNode;
      assert.equal(floor.type, 'highpass');
      assert.ok(floor.frequency.value > 160, `${floor.frequency.value} Hz is a contact’s`);
    }
    const pans = context.nodes.flatMap((node) =>
      node instanceof StubStereoPannerNode ? [node.pan.value] : []
    );
    assert.equal(
      pans.reduce((sum, pan) => sum + pan, 0),
      0,
      'it leans to a side, which is a bearing'
    );
  });

  it('is told on every tick and does nothing on most of them', () => {
    const { context, ctx, out } = rig();
    const bed = new ComplaintBed(ctx, out);
    bed.update(2, 0);
    context.resetLedger();
    for (let i = 1; i <= 20; i++) bed.update(2, i * TICK_S);
    assert.equal(context.ledger.scheduled, 0);
    assert.equal(context.createdCount, 0);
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

  it('has the hum up clear of the player’s own hull as well as down under it', () => {
    // §6: "if a player can mistake a mark for *nothing*, it is mixed wrong". With only
    // its two lowest notes, a field being worked is under a hull that is hardly moving.
    const { ringsHz } = VOICING[EchoMarkKind.IndustrialHum];
    const [creak, slow] = SELF_BANDS;
    const hullHz = Math.max(creak!.cutoffHz, slow!.cutoffHz);
    assert.ok(ringsHz.filter((hz) => hz > 1.5 * hullHz).length >= 2);
    for (const hz of ringsHz) assert.equal(hz % 97, 0, `${hz} Hz is no harmonic of the machine`);
  });

  it('has no two notes near enough to beat', () => {
    // §8 keeps a steady pulse for the Consortium, and a battle over a field being worked
    // is two kinds at once: 287 Hz in the one and 291 in the other would throb at four a
    // second. Twenty apart it is a roughness, which plate is meant to have.
    const notes = Object.values(VOICING)
      .flatMap((voicing) => voicing.ringsHz)
      .sort((a, b) => a - b);
    assert.ok(notes.length > 4, 'the premise: more than one kind has notes');
    notes.slice(1).forEach((hz, i) => {
      assert.ok(hz - notes[i]! > 20, `${notes[i]} and ${hz} Hz beat`);
    });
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

  it('is no louder for being several kinds at once, and is nearly all there in one', () => {
    // A razed base is wreck, battle and wake in one place, and it is their sum that has
    // to keep §6's 6 dB under the contact standing in them.
    const kinds = Object.keys(VOICING).map((key) => Number(key) as EchoMarkKind);
    for (let some = 1; some < 2 ** kinds.length; some++) {
      const read = new Map(
        kinds.filter((_, i) => (some >> i) & 1).map((kind, i) => [kind, [6, 3, 1.5, 1][i]!])
      );
      const levels = markLevels(read);
      assert.equal(levels.size, read.size);
      assert.ok(Math.hypot(...levels.values()) <= MARK_CEILING + 1e-9, `${read.size} kinds`);
    }
    // §6 warns of the other failure too, a mark mistaken "for *nothing*".
    const fresh = markLevels(new Map([[EchoMarkKind.Battle, 1]])).get(EchoMarkKind.Battle)!;
    assert.ok(fresh > MARK_CEILING * 0.9, `one fresh mark is ${fresh / MARK_CEILING} of all of it`);
    const faint = markLevels(new Map([[EchoMarkKind.IndustrialHum, 0.2]]));
    const rich = markLevels(new Map([[EchoMarkKind.IndustrialHum, 0.75]]));
    assert.ok(
      rich.get(EchoMarkKind.IndustrialHum)! > 2 * faint.get(EchoMarkKind.IndustrialHum)!,
      'and one hauler’s hum is still not four of them'
    );
    // The sum is of sounds that are out of phase, which filters on one noise are not.
    const { context, ctx, bus, out } = rig();
    new MarkBed(ctx, out).update(new Map(kinds.map((kind) => [kind, 1])), 0);
    assert.equal(bus.inputs.length, kinds.length);
    for (const node of context.nodes) {
      if (!(node instanceof StubBufferSourceNode)) continue;
      assert.ok(bus.inputs.filter((bed) => node.reaches(bed)).length <= 1, 'one noise, two beds');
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

describe('the plant inside a band (§4)', () => {
  it('leans with the SIG at full plant, and leaves the strokes on the clock alone', () => {
    const { ctx, out } = rig();
    const bed = new SelfBed(ctx, out);
    const nodes = bed as unknown as { out: StubGainNode; stroke: StubGainNode };
    bed.update(selfMixFor(70, false), 0);
    const cancels = () => nodes.stroke.gain.writes.filter((w) => w.method === 'cancel').length;
    const [low, before] = [nodes.out.gain.target, cancels()];
    bed.update(selfMixFor(84, false), 0.2);
    assert.ok(nodes.out.gain.target > low * 1.2, 'a hull working harder was no louder');
    assert.equal(cancels(), before, 'and lost its place in its own rhythm');
  });
});

describe('the hull at rest (§4)', () => {
  it('lets a creak go with its layer when the drive starts, and does not call it back', () => {
    // Cancelled half way down a straight ramp, a parameter goes back to where the
    // ramp began: a creak that was dying away got up again, under a drive.
    const { context, ctx, out } = rig();
    const bed = new SelfBed(ctx, out);
    let creak: StubGainNode | undefined;
    while (creak === undefined && context.currentTime < 30) {
      bed.update(selfMixFor(5, false), context.currentTime);
      context.advance(TICK_S);
      creak = context.nodes.find(
        (node): node is StubGainNode =>
          node.kind === 'GainNode' &&
          (node as StubGainNode).gain.writes.some((write) => write.method === 'linearRamp')
      );
    }
    assert.ok(creak !== undefined, 'the premise: a hull at rest creaks');
    const under = creak.gain.writes.length;
    const layer = creak.outputs[0] as StubGainNode;
    bed.update(selfMixFor(30, false), context.currentTime);
    assert.equal(creak.gain.writes.length, under, 'the creak under way was written over');
    assert.equal(layer.gain.target, 0, 'and yet it goes');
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

  it('writes no pitch for a corridor nobody can hear', () => {
    // A browser forgets a parameter's past as it renders it, and does not render
    // what is out of the graph. Written on every tick, a match without a corridor
    // was twelve thousand events for the first one to work through.
    const { context, ctx, out } = rig();
    const bed = new TunedBed(ctx, out);
    const none = tunedMixFor({ crystal: 1, riseM: 0, corridor: null });
    for (let i = 0; i < 100; i++) {
      bed.update(none, context.currentTime);
      context.advance(TICK_S);
    }
    const bent = () =>
      context.nodes.filter(
        (node): node is StubOscillatorNode =>
          node instanceof StubOscillatorNode && node.detune.writes.length > 0
      );
    assert.equal(bent().length, 0);
    const line = { pan: 0, rangeM: 200, hpFraction: 0.2 };
    bed.update(tunedMixFor({ crystal: 1, riseM: 0, corridor: line }), context.currentTime);
    assert.equal(bent().length, 1);
    assert.ok(bent()[0]!.detune.target < 0, 'and the first one heard is as flat as it should be');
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
