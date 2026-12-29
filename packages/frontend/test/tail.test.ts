/**
 * What a contact leaves in the water it is in — docs/audio-direction.md §9, "The tails".
 *
 * Until #2239 a contact died away alike in all six waters, against a table that gives each a
 * length, and no test said so. How loud a tail is and how long it takes, tools/audio-meter
 * reads off rendered audio (`tail:*`). Held here is what the voice asks for, played back
 * from the schedule it wrote.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Biome, Faction, ResolutionTier, SIM } from '@echoes/shared';
import {
  HeadlessAudioContext,
  StubBiquadFilterNode,
  StubBufferSourceNode,
  StubStereoPannerNode,
  installHeadlessAudio,
  uninstallHeadlessAudio,
  type AudioBufferLike,
  type ParamWrite,
  type StubGainNode,
} from './support/headlessAudio.ts';
import { ContactVoice, WASH, type VoiceInputs } from '../src/audio/contactVoice.ts';
import { AudioEngine } from '../src/audio/engine.ts';
import { SIXTY_DB, TAILS, TAIL_TOP_HZ, ensureTailNoise } from '../src/audio/tail.ts';
import {
  ALL_TIMBRES,
  CREATURE_TIMBRE,
  FACTION_TIMBRE,
  ORDNANCE_TIMBRE,
} from '../src/audio/timbre.ts';

const TICK_S = 1 / SIM.ECHO_HZ;
const { Contact, Bearing, Classification } = ResolutionTier;
const BIOMES = Object.keys(TAILS).map((key) => Number(key) as Biome);

/** What a parameter does, played back: what was taken back is gone, and the rest in order. */
function played(writes: readonly ParamWrite[]): (at: number) => number {
  let line: ParamWrite[] = [];
  for (const write of writes) {
    if (write.method === 'cancel') line = line.filter(({ at }) => at < write.at);
    else line.push(write);
  }
  line.sort((a, b) => a.at - b.at);
  return (when) => {
    let value = 0;
    for (const [i, { at, value: to, method, timeConstant = 0 }] of line.entries()) {
      if (at > when) break;
      const until = Math.min(when, line[i + 1]?.at ?? Infinity);
      value =
        method === 'setTargetAtTime'
          ? to + (value - to) * Math.exp((at - until) / timeConstant)
          : to;
    }
    return value;
  };
}

/** A voice, and the tail beside it: the only thing here made of noise with two sides. */
function rig(turn = 0.3) {
  const context = new HeadlessAudioContext();
  const bus = context.createGain();
  const from = context.nodes.length;
  const voice = new ContactVoice(
    context as unknown as AudioContext,
    bus as unknown as AudioNode,
    turn
  );
  const own = context.nodes.slice(from);
  const noise = own.find(
    (node): node is StubBufferSourceNode =>
      node instanceof StubBufferSourceNode &&
      (node.buffer as AudioBufferLike).numberOfChannels === 2
  )!;
  const ring = noise.outputs[0] as StubGainNode;
  const top = ring.outputs[0] as StubBiquadFilterNode;
  const side = top.outputs[0] as StubStereoPannerNode;
  const inputs = (over: Partial<VoiceInputs> = {}): VoiceInputs => ({
    tier: Bearing,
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
  /** When each strike let its tail go, and how high it stood at its highest before that. */
  const strikes = () => {
    const level = played(ring.gain.writes);
    return ring.gain.writes
      .filter((write) => write.method === 'setTargetAtTime' && write.value === 0)
      .map(({ at }) => {
        const before = Array.from({ length: 200 }, (_, i) => level(at - i * 0.004));
        return { at, height: Math.max(...before) };
      });
  };
  const level = (at: number): number => played(ring.gain.writes)(at);
  return { context, bus, voice, ring, top, side, inputs, run, strikes, level };
}

/** One strike in one water, and nothing after it. */
function struckIn(biome: Biome, over: Partial<VoiceInputs> = {}) {
  const all = rig();
  all.voice.update(all.inputs({ biome, breaksInS: 0, ...over }), 0);
  return all;
}

const db = (ratio: number): number => 20 * Math.log10(ratio);

describe('a contact rings on in the water it is in (§9, "The tails")', () => {
  it('falls 60 dB in the time its water is given', () => {
    const lasts: [Biome, number][] = [
      [Biome.OpenWater, 2.5],
      [Biome.ThermalVein, 1.2],
      [Biome.KelpForest, 0.8],
      [Biome.AbyssalTrench, 2.5],
      [Biome.ResonanceField, 2.5],
      [Biome.CoralRuins, 1.2],
    ];
    assert.equal(lasts.length, BIOMES.length, 'a water with no tail');
    for (const [biome, seconds] of lasts) {
      const { strikes, level } = struckIn(biome);
      const { at } = strikes()[0]!;
      const fell = db(level(at) / level(at + seconds));
      assert.ok(Math.abs(fell - 60) < 0.5, `${Biome[biome]}: ${fell} dB in ${seconds} s`);
    }
  });

  it('is what is left when the contact’s own sound is over, in the kelp too', () => {
    // The wash fell 60 dB in 2.2 s wherever it was, so a contact in kelp rang for as long as
    // one in the open and no water's own length could be heard for it.
    const washS = WASH.DECAY_S * SIXTY_DB;
    for (const biome of BIOMES) {
      assert.ok(washS < TAILS[biome].lastsS, `${Biome[biome]}: the wash takes ${washS} s`);
    }
  });

  it('answers late in a trench, and from four walls at once in the ruins', () => {
    const height = (biome: Biome) =>
      Math.max(
        ...struckIn(biome)
          .strikes()
          .map((s) => s.height)
      );
    const trench = struckIn(Biome.AbyssalTrench).level;
    const open = struckIn(Biome.OpenWater).level;
    // The voice holds its first strike back by up to 25 ms.
    assert.equal(trench(0.18), 0, 'the trench’s far wall is 180 ms away');
    assert.ok(open(0.18) > 0.7 * height(Biome.OpenWater), 'and the open sea has no wall');
    assert.ok(trench(0.4) > 0.9 * height(Biome.AbyssalTrench), 'and answers inside 400');

    const ruins = struckIn(Biome.CoralRuins).level;
    const heard = Array.from({ length: 400 }, (_, i) => ruins(i * 0.0005));
    const slaps = heard.flatMap((now, i) =>
      i > 0 && now > heard[i - 1]! && now >= (heard[i + 1] ?? Infinity) ? [i * 0.0005] : []
    );
    assert.equal(slaps.length, 4, `${slaps.length} reflections`);
    assert.ok(slaps.at(-1)! < 0.18, 'the last of them is a wall and not another arrival');
    for (const [i, at] of slaps.slice(1).entries()) {
      const between = heard.slice(slaps[i]! / 0.0005, at / 0.0005);
      assert.ok(db(heard[at / 0.0005]! / Math.min(...between)) > 6, 'two walls are one');
    }
  });

  it('is torn in a vein, never twice the same way, and to no beat', () => {
    const { ring, run } = rig();
    run(30, { biome: Biome.ThermalVein });
    const gusts: number[][] = [];
    let gust: number[] = [];
    for (const { value, at } of ring.gain.writes) {
      if (value === 0) {
        gusts.push(gust);
        gust = [];
      } else gust.push(at);
    }
    assert.ok(gusts.length > 10);
    const shapes = gusts.map((each) => each.map((at) => (at - each[0]!).toFixed(3)).join());
    assert.equal(new Set(shapes).size, shapes.length, 'a vein that repeats itself');
    // §8: "the only faction with a beat". A gust and a lull by turns, from one gust to the next.
    const uneven = gusts.map((each) => {
      const rises = each.filter((_, i) => i % 2 === 0);
      const waits = rises.slice(1).map((at, i) => at - rises[i]!);
      return Math.max(...waits) / Math.min(...waits);
    });
    uneven.sort((a, b) => a - b);
    assert.ok(uneven[0]! > 1.1, 'one strike in the vein is a drum roll');
    assert.ok(uneven[Math.floor(uneven.length / 2)]! > 1.6, `${uneven}`);
  });

  it('is louder for an arrival, and stands back twice as far as its contact once it is known', () => {
    // Eight tails fill the water between eight contacts' thumps, for most of a skirmish.
    const { voice, inputs, strikes, context } = rig();
    const out = (voice as unknown as { out: StubGainNode }).out.gain;
    const heights: number[] = [];
    const levels: number[] = [];
    for (const over of [
      { breaksInS: 0 },
      { breaksInS: 0, known: true },
      { breaksInS: 0, known: true, forward: true },
      { breaksInS: 0, accent: true },
    ]) {
      voice.update(inputs(over), context.currentTime);
      levels.push(out.target);
      context.advance(5);
      heights.push(strikes().at(-1)!.height);
    }
    const [news, known, forward, arriving] = heights as [number, number, number, number];
    assert.ok(Math.abs(db(known / news) - 2 * db(levels[1]! / levels[0]!)) < 0.1);
    assert.ok(Math.abs(db(known / news) + 10) < 0.2, `${db(known / news)} dB`);
    assert.ok(Math.abs(db(forward / news)) < 0.1, 'it stays back for a player gone quiet');
    assert.ok(arriving > 1.2 * news);
  });

  it('is no more from a contact that strikes oftener, and none from one that never does', () => {
    const power = (over: Partial<VoiceInputs>): number => {
      const { voice, run, strikes } = rig();
      run(40, { tier: Classification, ...over });
      const own = (voice as unknown as { out: StubGainNode }).out.gain.target;
      // A strike is let go once, however many a second there are of them.
      return strikes().reduce((sum, { height }) => sum + (height / own) ** 2, 0) / 40;
    };
    const thump = power({});
    assert.ok(thump > 0);
    const families: [string, Partial<VoiceInputs>, (typeof ALL_TIMBRES)[number]][] = [
      ['Consortium', { faction: Faction.Bathyarch }, FACTION_TIMBRE[Faction.Bathyarch]],
      ['Commune', { faction: Faction.Pelagia }, FACTION_TIMBRE[Faction.Pelagia]],
      ['Directorate', { faction: Faction.Directorate }, FACTION_TIMBRE[Faction.Directorate]],
      ['creature', { fauna: 0 }, CREATURE_TIMBRE],
      ['ordnance', { ordnance: 0 }, ORDNANCE_TIMBRE],
    ];
    assert.equal(families.length + 1, ALL_TIMBRES.length);
    for (const [name, is] of families) {
      const theirs = power(is);
      assert.ok(theirs > 0, `${name}: no tail at all`);
      assert.ok(theirs < 1.6 * thump, `${name}: ${(theirs / thump).toFixed(2)} times a thump’s`);
    }
    assert.equal(power({ faction: Faction.Hadron }), 0, 'a drone strikes nothing');
  });
});

describe('a tail takes nothing from what its contact says (§3, §9)', () => {
  it('has nothing of the contacts’ band in it, and a side for each ear', () => {
    // The thump's own reverberation would be every contact's 72 Hz held for two seconds.
    const buffer = ensureTailNoise(new HeadlessAudioContext() as unknown as AudioContext)!;
    const SPAN = 4800;
    const power = (data: Float32Array, hz: number): number => {
      let sum = 0;
      for (let from = 0; from + SPAN <= data.length; from += SPAN) {
        let [x, y] = [0, 0];
        for (let i = 0; i < SPAN; i++) {
          const turn = (2 * Math.PI * hz * i) / buffer.sampleRate;
          const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SPAN);
          x += data[from + i]! * window * Math.cos(turn);
          y += data[from + i]! * window * Math.sin(turn);
        }
        sum += x * x + y * y;
      }
      return sum;
    };
    const ears = [buffer.getChannelData(0), buffer.getChannelData(1)] as const;
    for (const data of ears) {
      const heard = power(data, 700);
      for (const hz of [50, 100, 150]) {
        const under = 10 * Math.log10(heard / power(data, hz));
        assert.ok(under > 20, `${hz} Hz is only ${under.toFixed(1)} dB down`);
      }
    }
    let [both, left, right] = [0, 0, 0];
    for (let i = 0; i < buffer.length; i++) {
      both += ears[0][i]! * ears[1][i]!;
      left += ears[0][i]! ** 2;
      right += ears[1][i]! ** 2;
    }
    assert.ok(Math.abs(both / Math.sqrt(left * right)) < 0.03, 'one noise in both ears');
  });

  it('is heard where its contact is, and from all round in the Fields alone', () => {
    // As loud in one ear as in the other it covered the wash, and the wash is what says
    // the bearing: the side a contact was heard on fell from 8 dB to 1.
    for (const biome of BIOMES) {
      const { voice, side, inputs, context } = struckIn(biome, { bearing: 0.2 });
      const own = (voice as unknown as { panner: StubStereoPannerNode }).panner.pan;
      const first = side.pan.writes[0]!;
      assert.equal(first.method, 'setValueAtTime', 'its first strike slides in from the middle');
      const nowhere = biome === Biome.ResonanceField;
      assert.equal(first.value, nowhere ? 0 : own.target, Biome[biome]);
      context.advance(TICK_S);
      voice.update(inputs({ biome, bearing: 2.6 }), context.currentTime);
      assert.ok(own.target < 0);
      assert.equal(side.pan.target, nowhere ? 0 : own.target, `${Biome[biome]}, across`);
    }
  });

  it('is Tier 2’s, and never a Tier-1 contact’s', () => {
    // A Tier-1 voice is the one thing that stands alone in the middle (§3).
    const { ring, side, run, strikes, context } = rig();
    run(6, { tier: Contact, bearing: undefined, rangeM: undefined });
    assert.deepEqual(ring.gain.writes, []);
    assert.equal(side.outputs.length, 0, 'and nothing is rendered for one');
    run(4);
    const heard = strikes().length;
    assert.ok(heard >= 1);
    const back = context.currentTime;
    run(6, { tier: Contact, bearing: undefined, rangeM: undefined });
    // The thump that was due when it fell back, and no more.
    assert.ok(strikes().filter(({ at }) => at > back + 1).length === 0, 'Tier 1 rang');
    assert.equal(side.outputs.length, 0, 'and is let go of once the last has rung out');
  });

  it('comes through what its contact comes through, up to a point, and loses its top first', () => {
    const opens = (over: Partial<VoiceInputs>): number => {
      const { voice, top, strikes } = struckIn(Biome.OpenWater, over);
      const own = (voice as unknown as { filter: StubBiquadFilterNode }).filter.frequency.target;
      const { at } = strikes()[0]!;
      const corner = played(top.frequency.writes);
      const first = corner(at - 0.01);
      assert.equal(first, Math.min(own, TAIL_TOP_HZ));
      assert.ok(corner(at + 1) < 0.8 * first && corner(at + 1) > first / 2);
      return own;
    };
    assert.ok(opens({ rangeM: 4000 }) < opens({ rangeM: 300 }));
    // Eight of these, let through whole, were half a decibel off the exposure strike (§12).
    assert.ok(opens({ tier: ResolutionTier.Track, rangeM: 200 }) > TAIL_TOP_HZ);
  });

  it('takes back the tail of a strike that is taken back, and of no other', () => {
    // docs/invariants.md, 25. A family's strikes are on the clock ahead of the caller, and
    // so is what they leave. One that has sounded is owed its answer: the trench's comes
    // after the next snapshot, which may be the one that lets a fixture go.
    const swarm = { tier: Classification, faction: Faction.Directorate };
    for (const [from, to, what] of [
      [swarm, {}, 'a click rang on once the hull had no name'],
      [{}, { tier: Contact, bearing: undefined, rangeM: undefined }, 'a Tier-1 contact rang'],
    ] as const) {
      let committed = 0;
      for (let demoted = 5; demoted <= 40; demoted++) {
        const { voice, ring, run, inputs, context } = rig();
        run(demoted * TICK_S, from);
        const now = context.currentTime;
        const due = ring.gain.writes.filter(({ at, value }) => at > now + 0.06 && value > 0);
        const before = ring.gain.writes.length;
        voice.update(inputs(to), now);
        if (due.length === 0) continue;
        committed++;
        const since = ring.gain.writes.slice(before);
        const cancel = since.find((write) => write.method === 'cancel');
        assert.ok(cancel !== undefined && cancel.at > now, what);
        assert.ok(
          due.every(({ at }) => at >= cancel.at),
          what
        );
        assert.equal(since.find((write) => write.method === 'setTargetAtTime')!.value, 0);
      }
      assert.ok(committed > 0, 'no demotion left anything committed, so this proved nothing');
    }

    const { voice, inputs, context, level } = rig();
    const fixture = { tier: Classification, biome: Biome.AbyssalTrench };
    voice.update(inputs({ ...fixture, struck: true, breaksInS: 0 }), 0);
    context.advance(TICK_S);
    voice.update(inputs({ ...fixture, struck: false, freshness: 0.99 }), TICK_S);
    assert.ok(level(0.45) > 0.1, 'a strike that was heard was not answered');
  });
});

describe('a tail nobody can hear is not rendered (§12)', () => {
  it('leaves the graph when it has rung out, and builds nothing to come back', () => {
    const { voice, side, bus, inputs, context } = rig();
    let joined = 0;
    voice.update(inputs({ biome: Biome.KelpForest }), 0);
    const built = context.nodes.length;
    for (let tick = 0; tick < 200; tick++) {
      voice.update(inputs({ biome: Biome.KelpForest }), context.currentTime);
      if (side.outputs.length > 0) joined++;
      assert.ok(side.outputs.length <= 1, 'joined twice');
      context.advance(TICK_S);
    }
    assert.equal(context.nodes.length, built);
    assert.ok(joined > 0 && joined < 120, `rendered on ${joined} ticks of 200`);
    voice.stop(context.currentTime);
    context.advance(1);
    assert.ok(!side.reaches(bus), 'it outlived its voice');
  });

  it('is made of what was made with the graph, and not on a contact’s tick', () => {
    const context = installHeadlessAudio();
    const engine = new AudioEngine();
    try {
      engine.start();
      let filled = 0;
      const { createBuffer } = context;
      context.createBuffer = (channels, length, rate) => {
        if (length > 1) filled++;
        return createBuffer.call(context, channels, length, rate);
      };
      const entries = [{ id: 1, tier: Bearing, biome: 0, freshness: 1, bearing: 1, rangeM: 500 }];
      engine.applyContacts({ tick: 100, entries });
      engine.onEchoTick();
      assert.equal(engine.activeContactVoices, 1);
      assert.equal(filled, 0, 'eight seconds of noise inside a 1 ms tick');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });
});
