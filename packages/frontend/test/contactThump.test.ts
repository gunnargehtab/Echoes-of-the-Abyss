/**
 * The unclassified voice — docs/audio-direction.md §3, at the voice itself.
 *
 * With §8's families off, which is the default (#731), this is every contact in
 * a match. It had been a held 55 Hz tone that wobbled by 3.4 dB, reported from a
 * phone as a hum three times over, with every rule about *which* contact sounds
 * and *where* tested and nothing about what it sounds like (#2229).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Biome, ResolutionTier, SIM } from '@echoes/shared';
import {
  HeadlessAudioContext,
  StubBiquadFilterNode,
  StubDelayNode,
  StubOscillatorNode,
  type StubAudioNode,
  type StubGainNode,
} from './support/headlessAudio.ts';
import {
  ContactVoice,
  ROUSED_WAIT,
  THUMP,
  VEIL,
  type VoiceInputs,
} from '../src/audio/contactVoice.ts';
import { BIOME_VOICING } from '../src/audio/biome.ts';

const TICK_S = 1 / SIM.ECHO_HZ;

function rig(startAt = 0) {
  const context = new HeadlessAudioContext();
  context.advance(startAt);
  const bus = context.createGain();
  const from = context.nodes.length;
  const voice = new ContactVoice(context as unknown as AudioContext, bus as unknown as AudioNode);
  const own = context.nodes.slice(from);
  const osc = own.find((node): node is StubOscillatorNode => node instanceof StubOscillatorNode)!;
  const filter = own.find(
    (node): node is StubBiquadFilterNode => node instanceof StubBiquadFilterNode
  )!;
  const delay = own.find((node): node is StubDelayNode => node instanceof StubDelayNode)!;
  const level = osc.outputs[0] as StubGainNode;
  const inputs = (over: Partial<VoiceInputs> = {}): VoiceInputs => ({
    tier: ResolutionTier.Bearing,
    biome: Biome.OpenWater,
    freshness: 1,
    bearing: 0.4,
    rangeM: 900,
    ...over,
  });
  const run = (seconds: number, over: Partial<VoiceInputs> = {}): void => {
    for (let t = 0; t < seconds - 1e-9; t += TICK_S) {
      voice.update(inputs(over), context.currentTime);
      context.advance(TICK_S);
    }
  };
  return { context, bus, voice, osc, filter, delay, level, inputs, run };
}

describe('the unclassified voice is a thump (§3)', () => {
  it('sounds, and then does not', () => {
    // "A low pressure-thump ... irregular period 1.2-2.5 s" is an event with
    // water between it and the next. What is left of the voice there is the whole
    // difference between that and a hum.
    const { level, run } = rig();
    run(20);
    const heard = level.gain.swells;
    assert.ok(heard.length >= 8, `${heard.length} thumps in 20 s`);
    for (const { to, back } of heard) {
      const depth = 20 * Math.log10(to / back);
      assert.ok(depth > 24, `a thump stands only ${depth.toFixed(1)} dB over what it leaves`);
    }
    const sounding = THUMP.RISE_S + THUMP.HOLD_S + 3 * THUMP.DECAY_S;
    for (let i = 1; i < heard.length; i++) {
      const gap = heard[i]!.at - heard[i - 1]!.at;
      assert.ok(gap >= 1.2 && gap <= 2.5, `${gap.toFixed(2)} s between thumps`);
      assert.ok(gap > 2 * sounding, 'more of the voice is sound than silence');
    }
  });

  it('opens at its own pitch, wherever in the match it opens', () => {
    // A new oscillator stands at 440 Hz. Gliding from there, every contact in the
    // game arrived as a whoop that fell three octaves in its first second.
    for (const tier of [ResolutionTier.Contact, ResolutionTier.Bearing, ResolutionTier.Track]) {
      const { voice, osc, inputs, context } = rig(100);
      voice.update(inputs({ tier }), context.currentTime);
      const first = osc.frequency.writes.find((write) => write.method !== 'cancel')!;
      assert.equal(first.method, 'setValueAtTime', 'the pitch glides in from a node’s default');
      assert.ok(first.value >= 40 && first.value <= 90, `§3: 40-90 Hz, not ${first.value}`);
    }
  });

  it('comes out from behind the water as it is resolved, and names nothing', () => {
    // §3: Tier 3 "still lightly veiled", Tier 4 not. With the families off this
    // is all that tells the two apart, and they had been the same signal.
    const corner = (over: Partial<VoiceInputs>): number => {
      const { voice, filter, inputs } = rig();
      voice.update(inputs(over), 0);
      return filter.frequency.target;
    };
    const at = (tier: ResolutionTier) => corner({ tier });
    assert.ok(at(ResolutionTier.Bearing) < at(ResolutionTier.Classification));
    assert.ok(at(ResolutionTier.Classification) < at(ResolutionTier.Track));
    assert.equal(VEIL[ResolutionTier.Track], 1);
  });

  it('dulls with range where range was sent, and never past hearing', () => {
    const corner = (over: Partial<VoiceInputs>): number => {
      const { voice, filter, inputs } = rig();
      voice.update(inputs(over), 0);
      return filter.frequency.target;
    };
    const near = corner({ rangeM: 200 });
    const far = corner({ rangeM: 4000 });
    assert.ok(far < near * 0.6, `§3: the low-pass tracks distance, ${near} Hz and ${far} Hz`);
    // At Tier 1 the server sent no range, and a corner that moved would be one.
    const heard = { tier: ResolutionTier.Contact, bearing: undefined } as const;
    assert.equal(corner({ ...heard, rangeM: undefined }), corner({ ...heard, rangeM: 4000 }));
    // The thump's own partials reach 216 Hz, and a small speaker has little else of it.
    for (const biome of Object.keys(BIOME_VOICING).map((key) => Number(key) as Biome)) {
      const dullest = corner({ biome, rangeM: 20_000 });
      assert.ok(dullest > 3 * 72 * 1.35, `${Biome[biome]}: ${dullest} Hz filters out the thump`);
    }
  });

  it('costs the bus what it puts on it', () => {
    const { voice, inputs, context } = rig();
    voice.update(inputs(), context.currentTime);
    assert.equal(voice.load, THUMP.DUTY);
    voice.update(inputs({ freshness: 0.1 }), context.currentTime);
    assert.ok(voice.load < 0.01, 'an echo nobody can hear was charged as a contact');
    voice.update(inputs({ known: true }), context.currentTime);
    assert.ok(voice.load < THUMP.DUTY / 3, 'nor is one that stands back a whole one');
    voice.stop(context.currentTime);
    assert.equal(voice.load, 0);
  });

  it('stands back 5 dB when it is known, and is forward again before it says its news', () => {
    const { voice, inputs, context } = rig();
    const level = (voice as unknown as { out: StubGainNode }).out.gain;
    voice.update(inputs(), context.currentTime);
    const full = level.target;
    context.advance(TICK_S);
    voice.update(inputs({ known: true }), context.currentTime);
    assert.ok(Math.abs(20 * Math.log10(level.target / full) + 5) < 0.05);
    context.advance(TICK_S);
    voice.update(inputs({ breaksInS: 0 }), context.currentTime);
    assert.equal(level.target, full);
    assert.ok(level.writes.at(-1)!.timeConstant! < 0.03, 'its thump lands before it is up');
  });

  it('comes forward for a player gone quiet, and is charged no more for it', () => {
    // Charged for the 5 dB, eight of them take 3 of it back from each other.
    const { voice, inputs, context } = rig();
    const level = (voice as unknown as { out: StubGainNode }).out.gain;
    voice.update(inputs(), context.currentTime);
    const full = level.target;
    voice.update(inputs({ known: true }), context.currentTime);
    const { load } = voice;
    voice.update(inputs({ known: true, forward: true }), context.currentTime);
    assert.equal(level.target, full);
    assert.equal(voice.load, load);
  });

  it('starts the train over when the contact is news, and takes back what was due', () => {
    const { voice, level, inputs, context, run } = rig();
    run(6);
    const now = context.currentTime;
    const before = level.gain.writes.length;
    voice.update(inputs({ tier: ResolutionTier.Track, breaksInS: 0, accent: true }), now);
    const since = level.gain.writes.slice(before);
    assert.equal(since[0]!.method, 'cancel', 'a thump already due lands on top of the news');
    const next = level.gain.swells.at(-1)!;
    assert.ok(next.at - now <= THUMP.SCATTER_S, `it was said ${next.at - now} s late`);
    const ordinary = level.gain.swells[1]!;
    assert.ok(next.to > ordinary.to, 'an arrival lands no harder than anything else');
  });

  it('is never stepped, though news lands on a thump still sounding', () => {
    // One in five does. The level was pinned to its floor before the new thump
    // rose from it, and a step down from the top of the last one is a click.
    const { level, run } = rig();
    run(2);
    for (let i = 0; i < 10; i++) {
      run(TICK_S, { breaksInS: 0 });
      run(0.4 + i * TICK_S);
    }
    const set = level.gain.writes.filter((write) => write.method === 'setValueAtTime');
    assert.deepEqual(set, [], 'the voice’s level jumps');
  });

  it('speaks when it is told to, and hard only when it is told to', () => {
    const says = (over: Partial<VoiceInputs>) => {
      const { voice, level, inputs, context, run } = rig();
      voice.update(inputs(over), context.currentTime);
      context.advance(TICK_S);
      run(3);
      return level.gain.swells;
    };
    const [first, second] = says({ breaksInS: 0.1, accent: true });
    assert.ok(Math.abs(first!.at - 0.1) <= THUMP.SCATTER_S);
    assert.ok(first!.to > second!.to, 'and the one after it is an ordinary thump');
    assert.equal(says({ breaksInS: 0.1 })[0]!.to, second!.to);
  });

  it('quickens for a creature that has turned, past any wait there is at rest', () => {
    // §3, "A creature that has turned": two thumps are enough to tell.
    const waits = (over: Partial<VoiceInputs>): number[] => {
      const { level, run } = rig();
      run(90, { tier: ResolutionTier.Classification, ...over });
      const at = level.gain.swells.map((swell) => swell.at);
      return at.slice(1).map((next, i) => next - at[i]!);
    };
    const rest = waits({});
    const roused = waits({ roused: true });
    assert.ok(Math.max(...roused) < Math.min(...rest), 'one wait could be either');
    assert.ok(Math.min(...roused) >= ROUSED_WAIT.LEAST_S);
    assert.ok(Math.max(...roused) - Math.min(...roused) > 0.3, 'a steady one is a beat (§8)');
    // Under Tier 3 nothing may tell a creature from a hull, whatever the voice is told.
    const unearned = waits({ tier: ResolutionTier.Bearing, roused: true });
    assert.ok(Math.min(...unearned) >= 1.2 - 1e-9);
  });

  it('thumps at once for one roused again, and is no rattle where it flickers', () => {
    // It is no news then, and its mark comes up all the same (§2).
    const tier = ResolutionTier.Classification;
    for (let phase = 0; phase < 12; phase++) {
      const { level, context, run } = rig();
      run(6 + phase * TICK_S, { tier });
      const at = context.currentTime;
      run(1.2, { tier, roused: true });
      const swells = level.gain.swells.map((swell) => swell.at);
      const last = swells.filter((each) => each < at).at(-1)!;
      const next = swells.find((each) => each >= at)!;
      const owed = Math.max(at + THUMP.SCATTER_S, last + ROUSED_WAIT.LEAST_S);
      assert.ok(next <= owed + 1e-9, `${next - at} s after it was roused again`);
      // Which is as long as the mark waits for it (rousedCreature.test.ts).
      assert.ok(next - at <= ROUSED_WAIT.LEAST_S);
    }
    const { voice, level, context, inputs } = rig();
    for (let i = 0; i < 150; i++) {
      voice.update(inputs({ tier, ...(i % 2 === 0 ? { roused: true } : {}) }), context.currentTime);
      context.advance(TICK_S);
    }
    const at = level.gain.swells.map((swell) => swell.at);
    const waits = at.slice(1).map((each, i) => each - at[i]!);
    assert.ok(Math.min(...waits) >= ROUSED_WAIT.LEAST_S - 1e-9, `${Math.min(...waits)} s apart`);
  });

  it('charges the bus for thumping oftener, and stops when the creature lets go', () => {
    const { voice, inputs, context } = rig();
    const tier = ResolutionTier.Classification;
    voice.update(inputs({ tier, roused: true }), context.currentTime);
    assert.ok(voice.load > 2 * THUMP.DUTY && voice.load < 1, `charged ${voice.load}`);
    voice.update(inputs({ tier }), context.currentTime);
    assert.equal(voice.load, THUMP.DUTY);
  });

  it('goes on parting from the rest it was found with, through the thumps they share', () => {
    // Every voice starts at its own point in the cycle and stands a few cents off
    // the others, and the two spreads have to add. Written the same way round they
    // cancelled, and whatever was found on one tick came into step two seconds
    // later, at 9 dB over what separate sounds come to.
    for (const [tier, hz] of [
      [ResolutionTier.Contact, 55],
      [ResolutionTier.Bearing, 72],
    ] as const) {
      const context = new HeadlessAudioContext();
      const bus = context.createGain();
      for (let i = 0; i < 8; i++) {
        const each = new ContactVoice(
          context as unknown as AudioContext,
          bus as unknown as AudioNode
        );
        each.update({ tier, biome: Biome.OpenWater, freshness: 1 }, 0);
      }
      const oscs = context.nodes.filter((node) => node instanceof StubOscillatorNode);
      let worst = 0;
      for (let t = 0.05; t < 3; t += 0.01) {
        let [x, y] = [0, 0];
        for (const osc of oscs) {
          const pitch = hz * 2 ** (osc.detune.value / 1200);
          const phase = 2 * Math.PI * pitch * (t - osc.startedAt!);
          x += Math.cos(phase);
          y += Math.sin(phase);
        }
        worst = Math.max(worst, 20 * Math.log10(Math.hypot(x, y) / Math.sqrt(oscs.length)));
      }
      assert.ok(worst < 4, `eight at ${hz} Hz come to ${worst.toFixed(1)} dB over eight sounds`);
    }
  });

  it('keeps no round, by itself or with another', () => {
    // §3: "irregular", and §8 has a beat to be the Consortium's. A wait worked out
    // from the clock came to repeat itself every eight thumps, and since every voice
    // read one clock they all came to the same round: a third of all pairs took
    // strict turns, a thump of one and a thump of the other, for minutes on end.
    const context = new HeadlessAudioContext();
    const bus = context.createGain();
    const from = context.nodes.length;
    const voices = Array.from(
      { length: 8 },
      () => new ContactVoice(context as unknown as AudioContext, bus as unknown as AudioNode)
    );
    const oscs = context.nodes
      .slice(from)
      .filter((node): node is StubOscillatorNode => node instanceof StubOscillatorNode);
    const inputs = { tier: ResolutionTier.Contact, biome: Biome.OpenWater, freshness: 1 };
    for (let t = 0; t < 240; t += TICK_S) {
      for (const voice of voices) voice.update(inputs, context.currentTime);
      context.advance(TICK_S);
    }
    const trains = oscs.map((osc) =>
      osc.frequency.writes
        .filter((write) => write.value === 55 * THUMP.SHARP)
        .map((write) => write.at)
        .filter((at) => at > 40 && at < 240)
    );
    for (const train of trains) {
      const waits = train.slice(1).map((at, i) => at - train[i]!);
      assert.ok(Math.min(...waits) >= 1.2 - 1e-9 && Math.max(...waits) <= 2.5 + 1e-9);
      for (let lag = 1; lag <= 24; lag++) {
        const off = waits.slice(lag).map((wait, i) => Math.abs(wait - waits[i]!));
        const median = off.sort((a, b) => a - b)[Math.floor(off.length / 2)]!;
        assert.ok(median > 0.1, `it repeats itself every ${lag}, to ${median.toFixed(3)} s`);
      }
    }
    for (const [i, one] of trains.entries())
      for (const other of trains.slice(i + 1)) {
        const both = [...one.map((at) => [at, 0]), ...other.map((at) => [at, 1])];
        both.sort((a, b) => a[0]! - b[0]!);
        const twice = both.slice(1).filter(([, who], k) => who === both[k]![1]).length;
        assert.ok(twice > 0, 'two contacts took strict turns for three minutes');
      }
  });

  /** A fixture heard for the first `onS` of every `periodS`, until `untilS`. */
  const struckTrain = (periodS: number, onS: number, untilS: number, forS: number) => {
    const { voice, level, inputs, context } = rig();
    const out = (voice as unknown as { out: StubGainNode }).out.gain;
    const open: [number, number][] = [];
    // Whole ticks: a sum of fifths drifts, and lands a strike on the tick after.
    for (let tick = 0; tick < forS * SIM.ECHO_HZ; tick++) {
      const into = tick % (periodS * SIM.ECHO_HZ);
      const struck = tick < untilS * SIM.ECHO_HZ && into < onS * SIM.ECHO_HZ;
      const since = into - onS * SIM.ECHO_HZ + 1;
      const freshness = struck ? 1 : Math.max(0, 1 - (since * TICK_S) / 20);
      const tier = ResolutionTier.Classification;
      voice.update(inputs({ tier, struck, freshness }), context.currentTime);
      open.push([tick / SIM.ECHO_HZ, out.target]);
      context.advance(TICK_S);
    }
    return { thumps: soundedThumps(level), open };
  };

  it('strikes a fixture once a strike, and lets it go between them', () => {
    // docs/mission-thin-water.md §7: a housing is loud for a second in every few,
    // and seven of them are "a rhythm". On the ghost's curve each thumped at its
    // own irregular wait whatever the machine did, under 2 dB down between strikes.
    const { thumps, open } = struckTrain(5, 1, 60, 60);
    const heard = thumps.filter((at) => at < 60);
    assert.equal(heard.length, 12, `${heard.length} thumps for twelve strikes`);
    for (const [i, at] of heard.entries())
      assert.ok(at - 5 * i >= 0 && at - 5 * i <= THUMP.SCATTER_S + 1e-9, `strike ${i} at ${at}`);
    for (const [at, level] of open) assert.equal(level > 0, at % 5 < 0.9, `at ${at} s`);
  });

  it('goes quiet when the machine does, and not twenty seconds after', () => {
    // "A player who did not hears seven machines and then six."
    const { thumps, open } = struckTrain(5, 1, 20, 40);
    assert.ok(Math.max(...thumps) < 16, 'it thumped after its last strike');
    assert.ok(open.every(([at, level]) => at < 16 || level === 0));
  });

  it('is no rattle at the edge of hearing', () => {
    // Heard on every other snapshot, a fixture struck on each return would thump
    // two and a half times a second.
    const { voice, level, inputs, context } = rig();
    for (let tick = 0; tick < 100; tick++) {
      const struck = tick % 2 === 0;
      const tier = ResolutionTier.Classification;
      voice.update(inputs({ tier, struck, freshness: struck ? 1 : 0.99 }), context.currentTime);
      context.advance(TICK_S);
    }
    const thumps = soundedThumps(level);
    assert.ok(thumps.length >= 5, 'it said nothing at all');
    for (let i = 1; i < thumps.length; i++)
      assert.ok(
        thumps[i]! - thumps[i - 1]! >= 1.2 - 1e-9,
        `${thumps[i]! - thumps[i - 1]!} s apart`
      );
  });

  it('sets the trench’s second arrival while nothing is coming out of it', () => {
    // A delay line whose length glides plays what is in it at another speed: a
    // copy of the contact bent to nearly twice its pitch, on every crossing.
    const { voice, delay, inputs, context, run } = rig();
    run(1);
    const crossed = context.currentTime;
    voice.update(inputs({ biome: Biome.AbyssalTrench }), crossed);
    const moves = delay.delayTime.writes.filter((write) => write.at >= crossed);
    assert.equal(moves.length, 1);
    assert.equal(moves[0]!.method, 'setValueAtTime', 'the line glides');
    const tap = delay.outputs.find((node) => node.reaches(voicePanner(context)))! as StubGainNode;
    const open = tap.gain.writes.find((write) => write.value > 0 && write.at > crossed)!;
    assert.ok(
      !tap.gain.writes.some((write) => write.value > 0 && write.at < moves[0]!.at),
      'the tap was open while the line moved'
    );
    assert.ok(open.at >= moves[0]!.at, 'and opened before it had');
    // A line out of the graph is not running, and keeps what it held when it was
    // parted: a thump from the last time the contact was in the trench.
    const { delayS } = BIOME_VOICING[Biome.AbyssalTrench];
    assert.ok(open.at - crossed > delayS, 'it opened on what the line held before it was joined');
  });

  it('opens the tap at once where the line has been running all along', () => {
    const { voice, delay, inputs, context, run } = rig();
    run(1, { biome: Biome.AbyssalTrench });
    const tap = delay.outputs.find((node) => node.reaches(voicePanner(context)))! as StubGainNode;
    voice.update(inputs({ biome: Biome.CoralRuins }), context.currentTime);
    const since = tap.gain.writes.filter((write) => write.at >= context.currentTime);
    assert.equal(since.find((write) => write.method !== 'cancel')!.value, 0, 'shut first');
    const open = since.find((write) => write.value > 0)!;
    assert.ok(open.at - context.currentTime < 0.1, `${open.at - context.currentTime} s of nothing`);
  });
});

/** When each thump that was not taken back before it sounded began, seconds. */
function soundedThumps(level: StubGainNode): number[] {
  const { writes, swells } = level.gain;
  return swells
    .filter(({ at, to }) => {
      const placed = writes.findIndex((write) => write.at === at && write.value === to);
      return !writes.slice(placed).some((write) => write.method === 'cancel' && write.at <= at);
    })
    .map(({ at }) => at);
}

function voicePanner(context: HeadlessAudioContext): StubAudioNode {
  return context.nodes.find((node) => node.kind === 'StereoPannerNode')!;
}
