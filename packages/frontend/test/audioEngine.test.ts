/**
 * The audio engine (#487).
 *
 * docs/audio-direction.md §1 makes the mix the *primary* information channel
 * rather than decoration on one, and `AudioEngine` is where that claim is
 * either kept or broken: the bus graph, the Precedence Law's ducking, the
 * voice cap, and the tick alignment that stops the mix implying knowledge the
 * server never sent. None of it had a test, because Node has no `AudioContext`.
 *
 * It has one now (test/support/headlessAudio.ts), and it is a full model
 * rather than a shrug: nodes record their edges and parameters record their
 * writes, so the questions this file asks — does every bus reach master through
 * its trim, did the score dip for a new contact, did a voice get reused — have
 * real answers.
 *
 * The budget is asserted as **counted work**, never as milliseconds.
 * `AUDIO_BUDGET_MS = 1` is a wall-clock spec number, and a wall-clock maximum
 * is the noisiest statistic a shared runner produces — the argument
 * packages/backend/test/match.test.ts makes at length about the simulation's
 * budgets applies unchanged here. What a tick *builds* is a property of the
 * algorithm: nodes created, sources started, parameters scheduled.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BellCall,
  Biome,
  EchoMarkKind,
  Faction,
  HazardPhase,
  ResolutionTier,
  SelfEventKind,
  SIM,
} from '@echoes/shared';
import {
  HeadlessAudioContext,
  installHeadlessAudio,
  uninstallHeadlessAudio,
  StubBiquadFilterNode,
  StubBufferSourceNode,
  StubGainNode,
  StubOscillatorNode,
  StubStereoPannerNode,
  type StubAudioNode,
} from './support/headlessAudio.ts';
import {
  AudioEngine,
  CONTACT_BOOST_MAX_DB,
  SELF_LOW_CUT_HZ,
  ceilingShape,
  crowdGain,
  dbToGain,
  type TrimBus,
} from '../src/audio/engine.ts';
import { ARRIVAL_GAP_S, NEWS_S } from '../src/audio/contactMixer.ts';
import { THUMP } from '../src/audio/contactVoice.ts';
import { MAX_CONTACT_VOICES } from '../src/audio/voiceAllocator.ts';
import { INTERFACE_CUE_GAP_S, INTERFACE_CUE_TAPS } from '../src/audio/interfaceCue.ts';
import { COMPLAINT } from '../src/audio/complaintBed.ts';
import { BUBBLE_Q } from '../src/audio/eruption.ts';
import { duckFor } from '../src/audio/precedence.ts';
import type { Layer } from '../src/audio/layer.ts';
import { MARK_CEILING, markLevels } from '../src/audio/markBed.ts';
import { NOBODYS } from '../src/audio/region.ts';
import { WORKS } from '../src/audio/regionBed.ts';
import { SILENT_MIX, selfMixFor } from '../src/audio/selfNoise.ts';
import { LAYER_LEVEL, PEDAL_LEVEL, SCORE_LAYERS, scoreMixFor } from '../src/audio/score.ts';
import type { ContactAudioEntry, ContactAudioFrame } from '../src/audio/contactMixer.ts';
import type { SelfAudioFrame } from '../src/audio/selfMixer.ts';

/** The master gain the -18 LUFS / -1 dBTP target fixes, from `engine.ts`. */
const MASTER_GAIN = 0.5;

const BUSES: TrimBus[] = ['music', 'world', 'contact', 'speech', 'self', 'ui'];

/** One contact the mix can voice, at a tier that actually sounds. */
function entry(id: number, over: Partial<ContactAudioEntry> = {}): ContactAudioEntry {
  return {
    id,
    tier: ResolutionTier.Bearing,
    biome: Biome.OpenWater,
    freshness: 1,
    bearing: 0.5,
    rangeM: 1800,
    ...over,
  };
}

function contactFrame(count: number, tick = 100): ContactAudioFrame {
  const entries: ContactAudioEntry[] = [];
  for (let i = 0; i < count; i++) entries.push(entry(i + 1));
  return { tick, entries };
}

function selfFrame(over: Partial<SelfAudioFrame> = {}): SelfAudioFrame {
  return {
    tick: 100,
    fleetSig: 40,
    silentRunning: false,
    sourS: 0,
    events: [],
    returns: [],
    yawRad: 0,
    ...over,
  };
}

/** A started engine and the context its graph lives in. */
function boot(): { engine: AudioEngine; context: HeadlessAudioContext } {
  const context = installHeadlessAudio();
  const engine = new AudioEngine();
  engine.start();
  return { engine, context };
}

/** Shortest number of edges from `from` to `to`, or -1 if unreachable. */
function hops(from: StubAudioNode, to: StubAudioNode): number {
  const seen = new Set<StubAudioNode>([from]);
  let frontier = [from];
  let distance = 0;
  while (frontier.length > 0) {
    if (frontier.includes(to)) return distance;
    const next: StubAudioNode[] = [];
    for (const node of frontier) {
      for (const out of node.outputs) {
        if (seen.has(out)) continue;
        seen.add(out);
        next.push(out);
      }
    }
    frontier = next;
    distance++;
  }
  return -1;
}

describe('the audio engine: a drive signature that breathes, and stays put', () => {
  /**
   * docs/audio-direction.md §8's drive signature is "the same thing
   * breathing": a short amplitude bump on a voice that is already running.
   * `scheduleThump` built that bump by reading the oscillator's live level
   * back, multiplying it, and easing down to the level it had read.
   *
   * Reading it back was wrong twice over, because the `cancelScheduledValues`
   * in the same breath cancels the ramp `update` scheduled at that instant —
   * so the read never saw the level the voice was being set to, only the one
   * it was leaving. A voice promoted while sounding read its previous bump's
   * tail and settled onto that, so every pulse started higher than the last.
   *
   * It bites hardest where §8 puts the fastest mechanism: the Directorate's
   * swarm is 9 events per second, so its pulse fires on every 5 Hz tick and
   * the level never gets an un-pulsed tick to fall back on. Measured before
   * the fix: 260x the voice's own level after eight seconds of being tracked,
   * still climbing, on a contact that had not changed in any way.
   *
   * The promotion is what makes this reproduce, and it is also what happens in
   * a match — a contact is heard before it is classified.
   */
  const heard = (tick: number): ContactAudioFrame => ({
    tick,
    entries: [
      {
        id: 1,
        tier: ResolutionTier.Bearing,
        biome: Biome.OpenWater,
        freshness: 1,
        bearing: 0.5,
        rangeM: 1800,
      },
    ],
  });
  const classified = (tick: number): ContactAudioFrame => ({
    tick,
    entries: [
      {
        id: 1,
        tier: ResolutionTier.Track,
        biome: Biome.OpenWater,
        faction: Faction.Directorate,
        freshness: 1,
        bearing: 0.5,
        rangeM: 1800,
      },
    ],
  });

  /** Every gain the voice itself builds — the buses sit at unity by design. */
  function voiceGains(context: HeadlessAudioContext, from: number): StubGainNode[] {
    return context.nodes
      .slice(from)
      .filter((node): node is StubGainNode => node.kind === 'GainNode');
  }

  it('does not ratchet a tracked contact upward, tick after tick', () => {
    const { engine, context } = boot();
    try {
      // §8's families are off by default (#731), and a voice with no mechanism
      // has no pulse to ratchet — so the fault this test was written for is
      // only reachable with the timbre on. Off, it would pass vacuously.
      engine.setContactTimbre(true);
      const beforeVoice = context.nodes.length;
      engine.applyContacts(heard(100));
      engine.onEchoTick();
      for (let tick = 1; tick <= 50; tick++) {
        context.advance(1 / SIM.ECHO_HZ);
        engine.applyContacts(tick <= 10 ? heard(100 + tick) : classified(100 + tick));
        engine.onEchoTick();
      }

      // §8's bump is 1.6x the voice's own level, and the loudest level any
      // branch of `update` sets is 0.5, so nothing may be driven past 0.8.
      for (const gain of voiceGains(context, beforeVoice)) {
        for (const write of gain.gain.writes) {
          assert.ok(
            write.value <= 0.8 + 1e-9,
            `a voice gain reached ${write.value.toFixed(3)}, past the 0.8 a drive signature can reach`
          );
        }
      }
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  /**
   * The same read-back silenced the opposite case. A contact already at Tier 3+
   * on its first frame had nothing to read but the oscillator's initial zero,
   * so it bumped to zero and settled at zero — a drive signature that never
   * sounded, on exactly the contacts §8 says a player must identify by ear.
   */
  it('sounds a drive signature on a contact that arrives already classified', () => {
    const { engine, context } = boot();
    try {
      engine.setContactTimbre(true);
      const beforeVoice = context.nodes.length;
      engine.applyContacts(classified(100));
      engine.onEchoTick();
      for (let tick = 1; tick <= 5; tick++) {
        context.advance(1 / SIM.ECHO_HZ);
        engine.applyContacts(classified(100 + tick));
        engine.onEchoTick();
      }

      // The bump is the only thing in a voice that sets a value outright
      // rather than ramping to one, so it is what identifies it. A lock tone
      // sets one too, and sets it to zero before its own ramp, which is why
      // this asks for the loudest rather than for any.
      const bumped = Math.max(
        ...voiceGains(context, beforeVoice).flatMap((gain) =>
          gain.gain.writes
            .filter((write) => write.method === 'setValueAtTime')
            .map((write) => write.value)
        )
      );
      assert.ok(
        bumped > 0.4,
        `the drive signature bumped to ${bumped.toFixed(3)}, which is inaudible`
      );
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  /**
   * The other half of #731's switch, at the engine rather than at the mixer.
   *
   * Off has to mean *no mechanism* rather than a quieter one: what the phone
   * reported was a sound it could not name, and a named sound at -6 dB is the
   * same sound. The contact still sounds — the tier's thump, panned, at its
   * range — which is why this asserts on the bump and not on the voice.
   *
   * Tier 3 rather than the Track the fixtures above use, so that nothing an
   * acquisition adds can be counted for either.
   */
  const atTierThree = (tick: number): ContactAudioFrame => ({
    tick,
    entries: [
      {
        id: 1,
        tier: ResolutionTier.Classification,
        biome: Biome.OpenWater,
        faction: Faction.Directorate,
        freshness: 1,
        bearing: 0.5,
        rangeM: 1800,
      },
    ],
  });

  /** How high each event took the voice: a strike steps to its peak, a thump swells to one. */
  function pulses(context: HeadlessAudioContext, from: number): number[] {
    return voiceGains(context, from).flatMap(({ gain }) =>
      gain.writes
        .filter((write) => write.method === 'setValueAtTime')
        .map((write) => write.value)
        .concat(gain.swells.map((thump) => thump.to))
        .filter((value) => value > 0.1)
    );
  }

  function runFiveTicks(engine: AudioEngine, context: HeadlessAudioContext): void {
    engine.applyContacts(atTierThree(100));
    engine.onEchoTick();
    for (let tick = 1; tick <= 5; tick++) {
      context.advance(1 / SIM.ECHO_HZ);
      engine.applyContacts(atTierThree(100 + tick));
      engine.onEchoTick();
    }
  }

  /**
   * `contactVoice.ts`'s two peaks, restated so a change to either fails here:
   * `DRIVE_LEVEL.THUMP_PEAK * NEWS`, since the first thump of a contact says it
   * is news, and `DRIVE_LEVEL.CLASSIFIED * BUMP`.
   *
   * Both tiers pulse — §3 gives the unclassified thump an "irregular period
   * 1.2-2.5 s" of its own, and switching the families off must not take that
   * away — so a pulse existing says nothing. What separates them is *which*
   * level it is bumped from, and how often.
   */
  const THUMP_PEAK = 0.56 * 1.4;
  const CLASSIFIED_PEAK = 0.5 * 1.6;

  it('leaves a Tier-3 contact on the tier thump while the families are off', () => {
    const { engine, context } = boot();
    try {
      assert.equal(engine.contactTimbreOn, false, 'off is the default (#731)');
      const beforeVoice = context.nodes.length;
      runFiveTicks(engine, context);

      const fired = pulses(context, beforeVoice);
      assert.ok(fired.length > 0, 'the contact still sounds: it is heard, just not identified');
      assert.ok(
        Math.max(...fired) <= THUMP_PEAK + 1e-9,
        `a pulse reached ${Math.max(...fired).toFixed(3)}, above the unclassified thump's own peak`
      );
      // And at the thump's rate rather than the swarm's: one pulse every
      // 1.2-2.5 s against nine cluster events a second, three clicks each.
      assert.ok(fired.length < 5, `${fired.length} pulses in a second is a mechanism, not a thump`);
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('gives it the mechanism back the moment the families are switched on', () => {
    const { engine, context } = boot();
    try {
      // The point of shipping this as a setting rather than as a build flag:
      // §8's acceptance test is an ear on a device, so the redesign has to be
      // auditionable against the current mix without a rebuild.
      engine.setContactTimbre(true);
      const beforeVoice = context.nodes.length;
      runFiveTicks(engine, context);

      const fired = pulses(context, beforeVoice);
      assert.ok(
        Math.max(...fired) > THUMP_PEAK,
        `the drive signature bumped to ${Math.max(...fired).toFixed(3)}, no louder than a thump`
      );
      assert.ok(Math.max(...fired) <= CLASSIFIED_PEAK + 1e-9, 'and never past its own peak');
      assert.ok(fired.length > 5, `${fired.length} pulses is the thump's rate, not the swarm's`);
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });
});

describe('the audio engine: the ceiling the device sees', () => {
  /**
   * docs/audio-direction.md §12 puts a true-peak ceiling on the mix, and the
   * graph had nothing enforcing it: six buses summed into master, the world
   * bus doubles under Silent Running and the contact trim adds up to +12 dB,
   * so a busy tick ran past full scale and the device clipped it. That is
   * heard as pain rather than as loudness, and it arrives soonest when §4 has
   * the player loudest — the one place the mix is meant to be oppressive by
   * design rather than damaging by accident.
   *
   * The curve is asserted as arithmetic, because that is what it is. Whether
   * a rendered mix stays under the ceiling then follows from the shape rather
   * than from a sampled signal nobody can reproduce on a different runner.
   */
  it('is transparent below the knee', () => {
    for (const level of [0, 0.05, 0.2, 0.45, 0.6, -0.3, -0.6]) {
      assert.equal(ceilingShape(level), level, `${level} passes through untouched`);
    }
  });

  it('never lets any level past -1 dBTP', () => {
    const peak = dbToGain(-1);
    // Far past anything the graph can produce: the measured worst case of the
    // self bus alone is 1.85, and a curve that only held to 2 would be a
    // ceiling with a hole in it.
    for (let level = 0; level <= 40; level += 0.01) {
      assert.ok(ceilingShape(level) <= peak, `${level.toFixed(2)} stays under the ceiling`);
      assert.ok(ceilingShape(-level) >= -peak, `${-level.toFixed(2)} stays under the ceiling`);
    }
  });

  it('rises without a corner, so limiting is never an event', () => {
    let previous = 0;
    for (let level = 0; level <= 4; level += 0.001) {
      const shaped = ceilingShape(level);
      assert.ok(shaped >= previous, `monotonic at ${level.toFixed(3)}`);
      // No step: a discontinuity at the knee would be audible as a click
      // exactly when the mix got busy.
      assert.ok(shaped - previous < 0.002, `continuous at ${level.toFixed(3)}`);
      previous = shaped;
    }
  });

  it('puts every path to the device through the ceiling', () => {
    const { engine, context } = boot();
    try {
      const ceiling = engine.outputCeiling as unknown as StubAudioNode | null;
      assert.ok(ceiling !== null, 'the ceiling exists once started');

      // Asserted over every node the context ever made, so a bus added later
      // that forgets the ceiling fails here rather than in someone's ears.
      const direct = context.nodes.filter(
        (node) => node !== ceiling && node.outputs.includes(context.destination)
      );
      assert.deepEqual(direct, [], 'only the ceiling reaches the destination');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  /**
   * The reason the ceiling is a shaper and not simply a lower MASTER_GAIN:
   * §4's bands have to stay audibly different from each other, and buying
   * headroom by turning the whole mix down spends exactly the range that
   * difference is made of.
   */
  it('leaves the nominal mix level alone', () => {
    const { engine } = boot();
    try {
      const master = engine.graph!.master as unknown as StubGainNode;
      assert.equal(master.gain.value, MASTER_GAIN, 'the headroom is unchanged by the ceiling');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });
});

describe('the audio engine: the graph it builds', () => {
  it('routes every bus to master through its own trim', () => {
    const { engine, context } = boot();
    try {
      const graph = engine.graph;
      assert.ok(graph !== null, 'the graph exists once started');
      const master = graph.master as unknown as StubAudioNode;
      const ceiling = engine.outputCeiling as unknown as StubAudioNode;
      assert.ok(ceiling !== null, 'the ceiling exists once started');

      // Every bus reaches master through its own trim: one hop to the trim,
      // one to master. The self bus takes one more, and only the self bus: its
      // low cut stands before its trim so the bed, the Lid and every self
      // one-shot are behind it (#663), and a user turning the self slider down
      // must not be able to route around it.
      for (const bus of BUSES) {
        const node = graph[bus] as unknown as StubAudioNode;
        const expected = bus === 'self' ? 3 : 2;
        assert.equal(hops(node, master), expected, `${bus} reaches master through its trim`);
      }
      // And the extra hop is the low cut itself, not some other node that
      // happens to be in the way: §11's speaker profile is only delivered if
      // this is a high-pass, at the corner engine.ts states, on this one bus.
      const lowCut = context.nodes.find(
        (node): node is StubBiquadFilterNode =>
          node instanceof StubBiquadFilterNode &&
          (graph.self as unknown as StubAudioNode).outputs.includes(node)
      );
      assert.ok(lowCut !== undefined, 'the self bus passes through a filter');
      assert.equal(lowCut.type, 'highpass', 'the self bus filter cuts the low end');
      assert.equal(lowCut.frequency.value, SELF_LOW_CUT_HZ, 'at the stated corner');
      for (const bus of BUSES.filter((name) => name !== 'self')) {
        const node = graph[bus] as unknown as StubAudioNode;
        assert.ok(
          !node.outputs.some((out) => out instanceof StubBiquadFilterNode),
          `${bus} is not low-cut — only the self bus is`
        );
      }
      // Master reaches the device, and reaches it through the ceiling. The
      // hop count is deliberately not the assertion: §11's speaker profile
      // (#663) sits between the two, and a test counting edges would have to
      // be edited every time the output chain gains a stage — which is the
      // change most in need of a test that still means something afterwards.
      assert.ok(hops(master, context.destination) > 0, 'master does not reach the device');
      assert.ok(hops(master, ceiling) > 0, 'master does not reach the device through the ceiling');
      assert.equal(hops(ceiling, context.destination), 1, 'the ceiling is the last node');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('builds once: a second start is free', () => {
    const { engine, context } = boot();
    try {
      const built = context.createdCount;
      assert.ok(built > 6, `the graph is more than its buses (${built} nodes)`);
      engine.start();
      engine.start();
      assert.equal(context.createdCount, built, 'repeat starts created no nodes');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('reports its state honestly through the context lifecycle', async () => {
    const context = installHeadlessAudio();
    const engine = new AudioEngine();
    try {
      assert.equal(engine.state, 'idle', 'idle before the unlock gesture');
      engine.start();
      assert.equal(engine.state, 'running');
      await context.suspend();
      assert.equal(engine.state, 'suspended', 'a hidden tab suspends rather than tears down');
      await context.resume();
      assert.equal(engine.state, 'running');
      await engine.destroy();
      assert.equal(context.state, 'closed', 'destroy released the device');
      assert.equal(engine.graph, null, 'and dropped the graph');
      assert.equal(engine.state, 'idle');
    } finally {
      uninstallHeadlessAudio();
    }
  });
});

describe('the audio engine: what a tick costs', () => {
  it('an idle tick allocates nothing', () => {
    const { engine, context } = boot();
    try {
      engine.onEchoTick();
      context.resetLedger();
      for (let i = 0; i < 20; i++) engine.onEchoTick();

      assert.equal(context.createdCount, 0, 'twenty empty ticks built no nodes');
      // It is not doing nothing, though: the Precedence Law and the duck are
      // written every tick whether or not anything arrived.
      assert.ok(context.ledger.scheduled > 0, 'the chain is still being driven');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('builds a voice per contact once, then reuses it', () => {
    const { engine, context } = boot();
    try {
      engine.applyContacts(contactFrame(5));
      engine.onEchoTick();
      assert.equal(engine.lastTickVoicesBuilt, 5, 'five contacts, five voices built');
      assert.equal(engine.activeContactVoices, 5);

      // The same picture again: the mixer should find every voice already in
      // hand. This is the pooling promise, and it is what keeps a steady
      // battle from rebuilding its whole mix five times a second.
      context.resetLedger();
      for (let tick = 1; tick <= 20; tick++) {
        engine.applyContacts(contactFrame(5, 100 + tick));
        engine.onEchoTick();
        assert.equal(engine.lastTickVoicesBuilt, 0, `tick ${tick} built no new voice`);
      }
      assert.equal(context.createdCount, 0, 'and allocated no new node across twenty ticks');
      assert.equal(engine.activeContactVoices, 5, 'the same five are still sounding');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('lets the picture go when the match ends or the signal drops (#1326)', () => {
    const { engine } = boot();
    try {
      const world = engine.graph!.world as unknown as StubGainNode;
      engine.applySelf(selfFrame({ fleetSig: 10 }));
      engine.applyContacts(contactFrame(5));
      engine.onEchoTick();
      assert.equal(engine.activeContactVoices, 5, 'the premise: five voices sounding');
      // A voice stops only on a frame that leaves its contact out, and the mix
      // hears none at a result or while the signal is lost: the shell lets the
      // picture go instead.
      engine.releasePicture();
      assert.equal(engine.activeContactVoices, 0, 'a voice held its last level');
      // §13 ducks the water under a contact only while it sounds, so the duck
      // lifts with the voices rather than at a tick that may never come.
      const water = world.gain.writes.at(-1)!.value;
      assert.ok(
        Math.abs(water - selfMixFor(10, false).worldGain) < 1e-9,
        `the water stayed at ${water}, ducked under contacts that had stopped`
      );
      // A reconnection's first snapshot brings back what the chart tracks.
      engine.applyContacts(contactFrame(2, 200));
      engine.onEchoTick();
      assert.equal(engine.activeContactVoices, 2);
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('hears a vent through the hull that is over it, and any other through the water (#2234)', () => {
    const { engine, context } = boot();
    try {
      const { self, world } = engine.graph as unknown as Record<'self' | 'world', StubGainNode>;
      const heard = (caught: boolean): { buses: boolean[]; opensTo: number } => {
        const from = context.nodes.length;
        engine.applySelf(selfFrame({ bursts: [{ pan: 0.5, near: 0.2, caught }] }));
        engine.onEchoTick();
        const made = context.nodes.slice(from);
        const panner = made.find((node) => node instanceof StubStereoPannerNode)!;
        const [last] = panner.inputs as StubBiquadFilterNode[];
        return {
          buses: [self, world].map((bus) => panner.reaches(bus)),
          opensTo: last!.frequency.value,
        };
      };
      const [under, weather] = [heard(true), heard(false)];
      assert.deepEqual(under.buses, [true, false]);
      assert.deepEqual(weather.buses, [false, true]);
      // And the distance is in the one and not in the other, which has a hull there.
      assert.ok(under.opensTo > 2 * weather.opensTo, `${under.opensTo}, ${weather.opensTo}`);
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('hears its own bells each on its side of the picture, over the water (#2464)', () => {
    const { engine, context } = boot();
    try {
      const { self, world } = engine.graph as unknown as Record<'self' | 'world', StubGainNode>;
      const from = context.nodes.length;
      const pans = [-0.5, 0, 0.7];
      engine.applySelf(
        selfFrame({
          bells: { call: BellCall.Every, bells: pans.map((pan) => ({ pan, near: 0.5 })) },
        })
      );
      engine.onEchoTick();
      const bells = context.nodes
        .slice(from)
        .filter((node): node is StubStereoPannerNode => node instanceof StubStereoPannerNode);
      assert.deepEqual(
        bells.map(({ pan }) => pan.value),
        pans
      );
      assert.ok(bells.every((bell) => bell.reaches(self) && !bell.reaches(world)));
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('hears an own charge go off on its side of the picture, over the water (#2512)', () => {
    const { engine, context } = boot();
    try {
      const { self, world } = engine.graph as unknown as Record<'self' | 'world', StubGainNode>;
      const from = context.nodes.length;
      engine.applySelf(selfFrame({ bangs: [{ pan: -0.5, near: 0.2 }] }));
      engine.onEchoTick();
      const panner = context.nodes
        .slice(from)
        .find((node): node is StubStereoPannerNode => node instanceof StubStereoPannerNode)!;
      assert.equal(panner.pan.value, -0.5);
      assert.deepEqual(
        [self, world].map((bus) => panner.reaches(bus)),
        [true, false]
      );
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('hears the hull in hand cross the layer in both ears, and not through the water (#2463)', () => {
    const { engine, context } = boot();
    try {
      const { self, world } = engine.graph as unknown as Record<'self' | 'world', StubGainNode>;
      const from = context.nodes.length;
      engine.applySelf(selfFrame({ crossed: true }));
      engine.onEchoTick();
      const ears = context.nodes
        .slice(from)
        .filter((node): node is StubStereoPannerNode => node instanceof StubStereoPannerNode)
        .filter((ear) => ear.reaches(self));
      assert.deepEqual(
        ears.map((ear) => ear.pan.value),
        [-1, 1]
      );
      assert.ok(ears.every((ear) => !ear.reaches(world)));
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it("puts the Sounder's call past every gain the mix writes, and nowhere in the stereo (#2231)", () => {
    const { engine, context } = boot();
    try {
      const { world } = engine.graph as unknown as Record<'world', StubGainNode>;
      const [slider] = world.outputs as StubGainNode[];
      // The worst the world bus is ever put to: full plant, and a contact arriving.
      engine.applySelf(selfFrame({ fleetSig: 90, sounderCall: true }));
      engine.applyContacts(contactFrame(1));
      const from = context.nodes.length;
      engine.onEchoTick();
      assert.ok(world.gain.target < 0.2, `the premise: the bus is down at ${world.gain.target}`);
      const call = context.nodes
        .slice(from)
        .filter((node) => node instanceof StubOscillatorNode && node.reaches(slider!));
      assert.ok(call.length > 0, "it is on the world's slider");
      for (const node of call) {
        assert.equal(node.reaches(world), false, '§5: the duck may not bury it');
      }
      const placed = context.nodes
        .slice(from)
        .filter((node) => node instanceof StubStereoPannerNode && node.reaches(slider!));
      assert.deepEqual(placed, [], '§5: non-directional, so it cannot be plotted');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('stops a vent working up when the match ends with a hull still over it (#2234)', () => {
    const { engine, context } = boot();
    try {
      const { self } = engine.graph as unknown as Record<'self', StubGainNode>;
      const bubbling = (): boolean =>
        context.nodes.some(
          (node) =>
            node instanceof StubBiquadFilterNode && node.Q.value === BUBBLE_Q && node.reaches(self)
        );
      assert.equal(bubbling(), false, 'it is rendered with nobody over a vent');
      const vent = { phase: HazardPhase.Warning, progress: 0.5, pan: 0, news: true };
      engine.applySelf(selfFrame({ vent }));
      engine.onEchoTick();
      assert.ok(bubbling());
      // No snapshot is coming to say that the hull is clear.
      engine.releasePicture();
      context.advance(3);
      assert.equal(bubbling(), false, 'and boiled on under the result');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it("drops a tracked corridor at a release and keeps the crystal and the player's own (#1332)", () => {
    const { engine } = boot();
    try {
      const theirs = { pan: -0.5, rangeM: 800, hpFraction: 0.9 };
      const mine = { pan: 0.75, rangeM: 2000, hpFraction: 1 };
      const tracked = {
        shares: [],
        crystal: 1,
        riseM: 0,
        corridor: theirs,
        ownCorridor: null,
        region: NOBODYS,
      };
      engine.applyTuned(tracked);
      engine.onEchoTick();
      assert.ok(engine.tunedMix!.corridor > 0, 'the premise: a tracked corridor sounding');
      const water = engine.tunedMix!.root;

      // A result: the tracks fade off the chart, so the corridor read off them
      // goes; the crystal is the ground and stays.
      engine.releasePicture();
      assert.equal(engine.tunedMix!.corridor, 0, 'a tracked corridor held under the result');
      assert.equal(engine.tunedMix!.root, water, 'the crystal went with it');

      // The deciding tick's snapshot after the result: the shell releases
      // before the tick, and the tick may not voice the tracked half again.
      engine.applyTuned(tracked);
      engine.releasePicture();
      engine.onEchoTick();
      assert.equal(engine.tunedMix!.corridor, 0, 'the deciding tick brought it back');

      // A nearer tracked line outranks the player's own while ticks run; at a
      // drop the bed falls back to the player's own line, not to silence.
      engine.applyTuned({
        shares: [],
        crystal: 1,
        riseM: 0,
        corridor: theirs,
        ownCorridor: mine,
        region: NOBODYS,
      });
      engine.onEchoTick();
      assert.equal(engine.tunedMix!.corridorPan, theirs.pan, 'the premise: the nearer line wins');
      engine.releasePicture();
      assert.equal(engine.tunedMix!.corridorPan, mine.pan, "the player's own line was dropped");
      assert.ok(engine.tunedMix!.corridor > 0);

      // A reconnection's first snapshot brings back what the chart tracks.
      engine.applyTuned(tracked);
      engine.onEchoTick();
      assert.equal(engine.tunedMix!.corridorPan, theirs.pan);
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('holds the voice cap however many contacts arrive', () => {
    const { engine } = boot();
    try {
      engine.applyContacts(contactFrame(MAX_CONTACT_VOICES * 3));
      engine.onEchoTick();
      // §1: the cap exists so the low band stays legible. A mix that voiced
      // every return would be mud, and mud is not an information channel.
      assert.ok(
        engine.activeContactVoices <= MAX_CONTACT_VOICES,
        `${engine.activeContactVoices} voices is inside the cap of ${MAX_CONTACT_VOICES}`
      );
      assert.equal(engine.activeContactVoices, MAX_CONTACT_VOICES, 'and spends all of it');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('holds the contact bus to a constant power as voices arrive', () => {
    // The fault #663 found behind the two #661 fixed: §12 caps the voices and
    // said nothing about what they cost between them, so they simply summed.
    // Measured at the bus, seven classified contacts peaked at +1.7 dBFS — a
    // mix built to be bent back by its own safety limiter, with none of the
    // headroom §12 reserves for the exposure strike left to reserve.
    //
    // Asserted as the law rather than as four numbers: one voice sounding
    // without a break is the reference and is untouched, more are quieter, and
    // the whole budget lands where the sum law for sources out of phase puts it.
    assert.equal(crowdGain(0), 1, 'an empty bus is not attenuated');
    assert.equal(crowdGain(1), 1, 'one contact is the reference and does not move');
    for (let voices = 2; voices <= MAX_CONTACT_VOICES; voices++) {
      assert.ok(
        crowdGain(voices) < crowdGain(voices - 1),
        `${voices} voices is not quieter per voice than ${voices - 1}`
      );
    }
    assert.ok(
      Math.abs(20 * Math.log10(crowdGain(MAX_CONTACT_VOICES)) + 9) < 0.1,
      'the full voice budget does not cost the 9 dB the sum law puts it at'
    );

    // And the engine actually writes it, multiplied into the Precedence Law's
    // own claim rather than replacing it — the two are independent facts about
    // the same bus, exactly as they are on the world bus.
    // And a thump is charged for the part of its period it sounds, not for the
    // whole of it: a head count turned a live contact down under silence (#2229).
    const { engine } = boot();
    try {
      const contact = engine.graph!.contact as unknown as StubGainNode;
      engine.applyContacts(contactFrame(MAX_CONTACT_VOICES + 1));
      engine.onEchoTick();
      const written = contact.gain.writes.at(-1);
      assert.ok(written !== undefined, 'the tick wrote nothing to the contact bus');
      const expected = duckFor('contact', 'contact') * crowdGain(MAX_CONTACT_VOICES * THUMP.DUTY);
      assert.ok(
        Math.abs(written.value - expected) < 1e-9,
        `the bus was written to ${written.value}, not the duck times the crowd gain`
      );
      // Less again where the player's own ping is what found them.
      engine.releasePicture();
      engine.applyContacts(contactFrame(MAX_CONTACT_VOICES));
      engine.applySelf(selfFrame({ events: [{ kind: SelfEventKind.Ping, unitId: 11 }] }));
      engine.onEchoTick();
      assert.ok(contact.gain.writes.at(-1)!.value < expected * 0.7, 'and the ping beside them');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('applies nothing until the tick — the mix never runs ahead of the server', () => {
    const { engine } = boot();
    try {
      engine.applyContacts(contactFrame(3));
      assert.equal(engine.activeContactVoices, 0, 'a frame handed over is not yet a sound');
      engine.onEchoTick();
      assert.equal(engine.activeContactVoices, 3, 'the tick is what applies it');

      // A frame superseded before its tick is simply dropped: the newer one is
      // strictly better information, and both sounding would be an artefact of
      // frame timing rather than of the water.
      engine.applyContacts(contactFrame(3, 101));
      engine.applyContacts(contactFrame(7, 102));
      engine.onEchoTick();
      assert.equal(engine.activeContactVoices, 7, 'the newest frame won');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('speaks a line on the tick, and two lines on one tick both sound', () => {
    const { engine } = boot();
    try {
      engine.say(
        { voice: 'concern', speakerId: 'marr', text: 'Contact bearing zero four.' },
        false
      );
      engine.say({ voice: 'order', speakerId: 'korrin', text: 'Hold your depth.' }, true);
      assert.equal(engine.speechCuesFired, 0, 'a line is buffered onto the Echo cadence');

      engine.onEchoTick();
      assert.equal(engine.speechCuesFired, 2, 'both lines hailed on the tick they drained on');
      engine.onEchoTick();
      assert.equal(engine.speechCuesFired, 2, 'and neither hailed twice');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('fires a self one-shot once, however often the server resends it', () => {
    const { engine } = boot();
    try {
      const event = { kind: SelfEventKind.BreakSilence, unitId: 11 };
      engine.applySelf(selfFrame({ events: [event] }));
      engine.onEchoTick();
      const first = engine.selfCuesFired;
      const fired = Object.values(first).reduce((a, b) => a + b, 0);
      assert.ok(fired > 0, `a self event sounded (${JSON.stringify(first)})`);

      // The same event on the same tick is a resend, not a second event.
      engine.applySelf(selfFrame({ events: [event] }));
      engine.onEchoTick();
      assert.deepEqual(engine.selfCuesFired, first, 'a resent one-shot did not double-fire');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('schedules the next tick one Echo period ahead', () => {
    const { engine, context } = boot();
    try {
      assert.equal(engine.nextTickTime(), 1 / SIM.ECHO_HZ, 'one Echo period from the clock');
      context.advance(3.5);
      assert.equal(engine.nextTickTime(), 3.5 + 1 / SIM.ECHO_HZ, 'and it follows the clock');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });
});

describe('the audio engine: the Precedence Law and the trims', () => {
  it('makes a live contact a claim on the chain, and ducks the water under it', () => {
    // #707. §13's table gives `A contact -> world 0.3`, and `DUCK_TABLE`
    // transcribed it correctly — but nothing ever named `contact` as the
    // loudest rung, so the whole row was unreachable and a contact ducked
    // nothing at all. The same shape of fault as #661's two: a level the doc
    // states with nothing in the graph making it true.
    //
    // Asserted at the bus rather than at the table, because the table was
    // never what was broken.
    const { engine } = boot();
    try {
      const world = engine.graph!.world as unknown as StubGainNode;

      engine.applySelf(selfFrame({ fleetSig: 10 }));
      engine.onEchoTick();
      const open = world.gain.writes.at(-1)!.value;
      assert.ok(
        Math.abs(open - selfMixFor(10, false).worldGain) < 1e-9,
        `an empty ocean wrote ${open}, not §4's own figure alone`
      );

      engine.applyContacts(contactFrame(3));
      engine.applySelf(selfFrame({ tick: 101, fleetSig: 10 }));
      engine.onEchoTick();
      const ducked = world.gain.writes.at(-1)!.value;
      assert.ok(
        Math.abs(ducked - open * duckFor('world', 'contact')) < 1e-9,
        `three live contacts wrote ${ducked}, not the water at §13's contact row`
      );
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  /** Drives contacts at Tier 1, and reads the first one's own level. */
  function known(count = 1) {
    const { engine, context } = boot();
    const entries = contactFrame(count).entries.map((entry) => ({
      ...entry,
      tier: ResolutionTier.Contact,
    }));
    let tick = 0;
    const play = (seconds: number, over: Partial<SelfAudioFrame>): number => {
      for (let i = 0; i < seconds * SIM.ECHO_HZ; i++) {
        engine.applyContacts({ tick: (tick += 12), entries });
        engine.applySelf(selfFrame({ tick, ...over, quieted: over.quieted === true && i === 0 }));
        engine.onEchoTick();
        context.advance(1 / SIM.ECHO_HZ);
      }
      const { live } = (engine as unknown as { mixer: { live: Map<number, unknown> } }).mixer;
      return ([...live.values()][0] as { out: StubGainNode }).out.gain.target;
    };
    return { engine, play };
  }

  it('brings the contacts already known forward while the water is open, and back with it', () => {
    // §4: "the map audibly fills with things that were always there". And for the one
    // hull that goes quiet as well as for all of them: with the water up and the
    // contacts not, a wreck is as loud as a ship for three seconds.
    const { engine, play } = known();
    try {
      const arriving = play(0.2, { fleetSig: 5 });
      const back = play(4, { fleetSig: 5 });
      assert.ok(back < 0.6 * arriving, `${back / arriving} of its own level`);
      assert.equal(play(1, { fleetSig: 5, silentRunning: true }), arriving);
      assert.equal(play(1, { fleetSig: 5 }), back);
      assert.equal(play(1, { fleetSig: 30, quieted: true }), arriving, 'one hull of several');
      assert.equal(play(3, { fleetSig: 30 }), back);
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('takes nothing back from a full bus of them for coming forward', () => {
    const { engine, play } = known(8);
    try {
      const bus = engine.graph!.contact as unknown as StubGainNode;
      play(4, { fleetSig: 5 });
      assert.equal(bus.gain.target, 1, 'the premise: eight that stand back are not a crowd');
      play(1, { fleetSig: 5, silentRunning: true });
      assert.equal(bus.gain.target, 1, 'they came forward by five, and gave up three of it');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('holds §6 residue margin wherever the water opens, which is where it broke', () => {
    // §6: a mark is "always at least 6 dB below the live contact bus". Asserted as
    // arithmetic across the whole chain rather than at nominal bus gains, because the
    // place it failed was the product: Silent Running puts the world bus up by 1.995
    // (§4's inversion) and nothing paid for it. One hull going quiet does the same.
    // Against a contact already known, which nothing is ducked for. How loud either
    // is, the meter reads.
    //
    // All of it at once, because a razed base leaves three kinds in one place, and it is
    // the sum of them that has to keep it.
    const kinds = [
      EchoMarkKind.Battle,
      EchoMarkKind.DestroyedStructure,
      EchoMarkKind.IndustrialHum,
      EchoMarkKind.TorpedoWake,
    ];
    const residue = Math.hypot(...markLevels(new Map(kinds.map((kind) => [kind, 6]))).values());
    assert.ok(residue <= MARK_CEILING + 1e-9);
    const { engine, play } = known();
    try {
      const world = engine.graph!.world as unknown as StubGainNode;
      const rest = { fleetSig: 5 };
      play(4, rest);
      for (const [how, over] of Object.entries({
        'at rest': rest,
        'running silent': { ...rest, silentRunning: true },
        'with one hull going quiet': { fleetSig: 30, quieted: true },
      })) {
        play(4, rest);
        const contact = play(1, over);
        const margin = 20 * Math.log10(contact / (world.gain.target * residue));
        assert.ok(margin >= 6, `${how}, residue is ${margin.toFixed(1)} dB under a known contact`);
      }
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('gives a line room in a vent, and writes no bus for it', () => {
    // §13 leaves the world bus alone under a line, because it carries more than water.
    // And a line is whispered when the roar is loudest, to a force running silent.
    const { engine, context } = boot();
    try {
      const world = engine.graph!.world as unknown as StubGainNode;
      const { way } = (engine as unknown as { waterBed: { way: StubGainNode } }).waterBed;
      const shares = [0, 0, 0, 0, 0, 0];
      shares[Biome.ThermalVein] = 1;
      let tick = 0;
      const play = (seconds: number): void => {
        for (let i = 0; i < seconds * SIM.ECHO_HZ; i++) {
          engine.applySelf(selfFrame({ tick: (tick += 12), fleetSig: 5, silentRunning: true }));
          engine.applyTuned({
            shares,
            crystal: 0,
            riseM: 0,
            corridor: null,
            ownCorridor: null,
            region: NOBODYS,
          });
          engine.onEchoTick();
          context.advance(1 / SIM.ECHO_HZ);
        }
      };
      play(1);
      assert.equal(way.gain.target, 1, 'the premise: nobody is speaking');
      const text = 'Shift change. Lines nine through twelve are live and the count is ours.';
      engine.say({ voice: 'concern', speakerId: 'osk', text }, true);
      play(1);
      assert.ok(20 * Math.log10(way.gain.target) < -11.9, 'the roar stands over the channel');
      assert.equal(world.gain.target, SILENT_MIX.WORLD_GAIN, 'and the bus is not its to write');
      play(10);
      assert.equal(way.gain.target, 1, 'the channel has closed, and the vent is a vent again');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('gives the vent back when the last line is done, though nothing ticks any more', () => {
    // A signal can be lost in the middle of a line, and a mission's deciding one comes
    // after its last snapshot. §3 of that moment: "what is left is the water."
    const { engine, context } = boot();
    try {
      const { way } = (engine as unknown as { waterBed: { way: StubGainNode } }).waterBed;
      const until = (): number => (engine as unknown as { speechUntil: number }).speechUntil;
      const speak = (text: string): void =>
        engine.say({ voice: 'concern', speakerId: 'osk', text }, false);
      const shares = [0, 0, 0, 0, 0, 0];
      shares[Biome.ThermalVein] = 1;
      engine.applyTuned({
        shares,
        crystal: 0,
        riseM: 0,
        corridor: null,
        ownCorridor: null,
        region: NOBODYS,
      });
      speak('Cut it.');
      engine.onEchoTick();
      engine.releasePicture();
      const first = until();
      speak('The count is closed. The pumps go on, and nobody has asked them to.');
      engine.hailNow();
      assert.ok(until() > first + 1, 'the premise: the second line outlasts the first');
      context.advance(first + 0.5 - context.currentTime);
      assert.ok(way.gain.target < 0.26, 'the end of one line is not the end of the other');

      // A browser can say a sound is over a block before its own clock is there.
      context.advance(until() - 0.002 - context.currentTime);
      assert.ok(way.gain.target < 0.26, 'and nothing stands up while it is spoken');
      const bells = context.nodes.filter(
        (node): node is StubBufferSourceNode =>
          node instanceof StubBufferSourceNode && node.startedAt === until()
      );
      for (const bell of bells) bell.endIfDue(Number.POSITIVE_INFINITY);
      assert.equal(way.gain.target, 1, 'the roar never comes back');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('leaves the water open past a swell for a contact that arrived under it', () => {
    const { engine, context } = boot();
    try {
      const world = engine.graph!.world as unknown as StubGainNode;
      const open: number[] = [];
      for (let i = 0; i < 4 * SIM.ECHO_HZ; i++) {
        const tick = 12 * (i + 1);
        engine.applyContacts(contactFrame(i < 2 * SIM.ECHO_HZ ? 0 : 1, tick));
        engine.applySelf(selfFrame({ tick, fleetSig: 5, silentRunning: true, quieted: i === 0 }));
        engine.onEchoTick();
        open.push(world.gain.target);
        context.advance(1 / SIM.ECHO_HZ);
      }
      assert.deepEqual([...new Set(open)], [SILENT_MIX.WORLD_GAIN]);
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('opens the water by §4’s full 6 dB under a contact as over nothing', () => {
    // The duck multiplies both sides of the inversion, so it takes no part of it.
    const { engine } = boot();
    try {
      const world = engine.graph!.world as unknown as StubGainNode;
      const at = (tick: number, silentRunning: boolean): number => {
        engine.applyContacts(contactFrame(4, tick));
        engine.applySelf(selfFrame({ tick, fleetSig: 5, silentRunning }));
        engine.onEchoTick();
        return world.gain.writes.at(-1)!.value;
      };
      const [quiet, loud] = [at(100, true), at(112, false)];
      assert.ok(quiet < SILENT_MIX.WORLD_GAIN, 'the premise: they have just arrived');
      assert.ok(Math.abs(quiet / loud - SILENT_MIX.WORLD_GAIN) < 1e-9);
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('ducks the score once for a new contact, and lets it back up under an old one', () => {
    // §10: "a new contact ducks the score". It was ducked twice, by §13's table
    // and again by a level measured off the contact bus, and for as long as
    // anything was tracked, which is all of a match: 19.6 dB down for the length
    // of it (#2229).
    const { engine, context } = boot();
    try {
      const music = engine.graph!.music as unknown as StubGainNode;
      const down = music.outputs[0] as StubGainNode;
      assert.equal(down.outputs[0], engine.graph!.master as unknown as StubAudioNode);
      const hold = (tick: number): void => {
        engine.applyContacts(contactFrame(1, tick));
        engine.onEchoTick();
        context.advance(1 / SIM.ECHO_HZ);
      };

      hold(100);
      assert.equal(music.gain.target, duckFor('music', 'contact'), 'the new contact');
      assert.ok(music.gain.writes.at(-1)!.timeConstant! <= 0.04 / 3 + 1e-9, '§10: 40 ms');
      for (let i = 1; i <= NEWS_S * SIM.ECHO_HZ + 1; i++) hold(100 + i * 12);
      assert.equal(music.gain.target, 1, 'the score stayed down under a contact already known');
      assert.equal(down.gain.writes.length, 0, 'the trim is the user’s and nothing else writes it');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('lets contacts boost to +12 dB and nothing else above unity', () => {
    const { engine } = boot();
    try {
      engine.setBusTrim('contact', 99);
      assert.equal(
        engine.busTrim('contact'),
        dbToGain(CONTACT_BOOST_MAX_DB),
        'contacts cap at the +12 dB §11 allows'
      );
      for (const bus of BUSES.filter((name) => name !== 'contact')) {
        engine.setBusTrim(bus, 99);
        assert.equal(engine.busTrim(bus), 1, `${bus} caps at unity — atmosphere may only go down`);
      }
      engine.setBusTrim('world', -5);
      assert.equal(engine.busTrim('world'), 0, 'and nothing goes below silence');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('holds a trim set before the graph exists, and applies it at build time', () => {
    const context = installHeadlessAudio();
    const engine = new AudioEngine();
    try {
      // Settings load before the first user gesture, and the graph is lazy.
      engine.setBusTrim('speech', 0.25);
      engine.setMasterVolume(0.5);
      assert.equal(engine.busTrim('speech'), 0.25, 'held while there is nowhere to put it');

      engine.start();
      const master = engine.graph!.master as unknown as StubGainNode;
      assert.equal(
        master.gain.value,
        MASTER_GAIN * 0.5,
        'master volume composes under the fixed headroom, never replaces it'
      );
      const speechTrim = (engine.graph!.speech as unknown as StubAudioNode)
        .outputs[0] as StubGainNode;
      assert.equal(speechTrim.gain.value, 0.25, 'and the buffered trim landed on its node');
      void context;
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('writes the bus gains every tick, not only when a frame arrived', () => {
    const { engine } = boot();
    try {
      const contact = engine.graph!.contact as unknown as StubGainNode;
      const before = contact.gain.writes.length;
      engine.onEchoTick();
      assert.ok(
        contact.gain.writes.length > before,
        'the Precedence Law is re-asserted on every tick'
      );
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });
});

describe('the audio engine: ground that is coming down (§9, #2232)', () => {
  it('is under the World slider, and under nothing the player does', () => {
    const { engine, context } = boot();
    try {
      const { world, master } = engine.graph as unknown as Record<'world' | 'master', StubGainNode>;
      const before = new Set(context.nodes.filter((node) => node.reaches(master)));
      engine.applyComplaint(3);
      engine.applySelf(selfFrame({ fleetSig: 90 }));
      engine.applyContacts(contactFrame(3));
      engine.onEchoTick();
      context.advance(2);
      assert.ok(world.gain.value < 0.6, 'full plant and an arrival are down on the bus');
      const [level] = context.nodes.filter(
        (node): node is StubGainNode =>
          node instanceof StubGainNode &&
          Math.abs(node.gain.value - COMPLAINT[3].level) < 0.1 &&
          node.reaches(master) &&
          !before.has(node)
      );
      assert.ok(level !== undefined, 'the ground is not in the mix');
      assert.equal(level.reaches(world), false, 'it is masked by the player’s own noise');
      // Straight into the trim the slider moves, and from there to master.
      const [trim] = level.outputs as StubGainNode[];
      engine.setBusTrim('world', 0);
      context.advance(2);
      assert.ok(trim!.gain.value < 1e-3);
      assert.deepEqual(trim!.outputs, [master]);
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('goes with the picture, and comes back with the next snapshot', () => {
    const { engine, context } = boot();
    try {
      engine.applyComplaint(1);
      assert.equal(engine.complaintLevel, null, 'ahead of the tick');
      engine.onEchoTick();
      assert.equal(engine.complaintLevel, 1);
      // A lost signal, or a result: no snapshot is coming to say that it holds.
      engine.applyComplaint(1);
      engine.releasePicture();
      engine.onEchoTick();
      assert.equal(engine.complaintLevel, null);
      context.advance(1);
      engine.applyComplaint(2);
      engine.onEchoTick();
      assert.equal(engine.complaintLevel, 2);
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });
});

describe('the audio engine: the tone that decides a mission (§3, §4, #2465)', () => {
  it('is answered over the result card, and nothing else of that snapshot is heard', () => {
    // The last of a tuning's six. The room announces the result, and then sends the snapshot
    // that says how the hold ended; the client lets the picture go on each (#1326).
    for (const [end, replies] of [
      [{ heldS: 20, ofS: 20, answered: true as const }, 1],
      [{ heldS: 20, ofS: 20 }, 0],
      [{ heldS: 12, ofS: 20 }, 0],
    ] as const) {
      const { engine, context } = boot();
      try {
        engine.applySelf(selfFrame({ fleetSig: 80, plantSig: 0, tone: { sig: 80, share: 0.99 } }));
        engine.onEchoTick();
        context.advance(1 / SIM.ECHO_HZ);
        engine.releasePicture();
        const from = context.nodes.length;
        const events = [
          { kind: SelfEventKind.ToneEnded, unitId: 1, tone: end },
          { kind: SelfEventKind.Lost, unitId: 2 },
        ];
        engine.applySelf(selfFrame({ fleetSig: 80, events }));
        engine.releasePicture();
        engine.onEchoTick();
        const { self, music } = engine.graph as unknown as Record<'self' | 'music', StubGainNode>;
        const struck = context.nodes
          .slice(from)
          .filter((node) => node.kind === 'OscillatorNode' && node.reaches(self));
        assert.equal(struck.length, 2 * replies, 'a side each');
        assert.equal(music.gain.target, 1, 'and nothing is left held down for it');
      } finally {
        void engine.destroy();
        uninstallHeadlessAudio();
      }
    }
  });
});

describe('the audio engine: the works of the West Wall (§9, #2239)', () => {
  it('runs none where the ground is failing, nor under the result, till it is told it holds', () => {
    // "A sector that goes quiet is a sector that has been sealed" (docs/habitats.md §3), and
    // they are in the rock's own register: running, they would have 3 dB of its groan.
    const { engine, context } = boot();
    try {
      const { region } = (
        engine as unknown as { waterBed: { region: { works: { level: StubGainNode } } } }
      ).waterBed;
      const works = () => region.works.level.gain.target;
      const wall = {
        shares: [1, 0, 0, 0, 0, 0],
        crystal: 0,
        riseM: 0,
        corridor: null,
        ownCorridor: null,
        region: { ...NOBODYS, works: 1 },
      };
      const tick = (complaint: 1 | null) => {
        engine.applyTuned(wall);
        engine.applyComplaint(complaint);
        engine.onEchoTick();
        context.advance(1 / SIM.ECHO_HZ);
      };
      // Asset Recovery's face groans from its first tick, so its pumps never start.
      tick(1);
      assert.equal(works(), 0, 'the pumps ran under the groan');
      // A result lets go of the groan, and the face is no less down for it. The client lets
      // go twice, on the result and on the deciding tick's snapshot after it (#1326).
      engine.releasePicture();
      tick(1);
      engine.releasePicture();
      engine.releasePicture();
      assert.equal(engine.complaintLevel, null);
      assert.equal(works(), 0, 'the pumps started under the result card');
      // And a rematch is on ground that holds, until it does not.
      tick(null);
      assert.equal(works(), WORKS.LEVEL);
      tick(1);
      assert.equal(works(), 0, 'the pumps ran on as the ground began to go');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });
});

describe('the audio engine: the score (§10, #1599)', () => {
  /** Longer than a band is held after the fleet drops out of it (§4). */
  const PAST_THE_HOLD_S = 2;

  /**
   * The score's levels, off the score itself and not by walking the graph: a layer
   * that is closed is not in it.
   */
  function scoreNodes(engine: AudioEngine): { layers: StubGainNode[]; pedal: StubGainNode } {
    const { score } = engine as unknown as { score: { layers: Layer[]; pedal: Layer } };
    const levelOf = (layer: Layer) => layer.level as unknown as StubGainNode;
    return { layers: score.layers.map(levelOf), pedal: levelOf(score.pedal) };
  }

  it('rides the music bus, and so the duck and the Music trim', () => {
    const { engine } = boot();
    try {
      engine.applySelf(selfFrame({ fleetSig: 80 }));
      engine.onEchoTick();
      const { layers, pedal } = scoreNodes(engine);
      assert.equal(layers.length, SCORE_LAYERS, 'one layer per §4 band');
      const master = engine.graph!.master as unknown as StubAudioNode;
      const music = engine.graph!.music as unknown as StubAudioNode;
      for (const node of [...layers, pedal]) {
        assert.ok(node.reaches(music), 'a part of the score bypasses the music bus');
        assert.ok(node.reaches(master));
      }
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('is silent until the server first describes the fleet', () => {
    // The port's engine never receives an own-force frame, which is the whole
    // of how the shell keeps its own piece.
    const { engine, context } = boot();
    try {
      for (let i = 0; i < 10; i++) engine.onEchoTick();
      const { layers, pedal } = scoreNodes(engine);
      assert.equal(engine.scoreBand, null);
      assert.ok(
        layers.every((layer) => layer.gain.value === 0),
        'a layer opened on its own'
      );
      assert.equal(pedal.gain.value, 0, 'the pedal opened on its own');
      const pedals = context.nodes.filter(
        (node): node is StubOscillatorNode =>
          node instanceof StubOscillatorNode && node.reaches(pedal)
      );
      assert.equal(pedals.length, 2);
      assert.ok(
        pedals.every((osc) => osc.startedAt === null),
        'the pedal started early'
      );
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it("opens the layers of the fleet's band, and builds nothing on the tick", () => {
    const { engine, context } = boot();
    try {
      engine.onEchoTick();
      context.resetLedger();
      engine.applySelf(selfFrame({ fleetSig: 80 }));
      engine.onEchoTick();
      assert.equal(context.createdCount, 0, 'the tick that began the score built nodes');
      assert.equal(engine.scoreBand, 3, 'SIG 80 is full plant');
      const { layers, pedal } = scoreNodes(engine);
      assert.deepEqual(
        layers.map((layer) => layer.gain.target),
        scoreMixFor(80, false).layers
      );
      assert.equal(pedal.gain.target, scoreMixFor(80, false).pedal);

      context.advance(PAST_THE_HOLD_S);
      engine.applySelf(selfFrame({ tick: 101, fleetSig: 10 }));
      engine.onEchoTick();
      assert.equal(engine.scoreBand, 0, 'and falls back with the fleet');
      assert.deepEqual(
        layers.map((layer) => layer.gain.target),
        [LAYER_LEVEL[0], 0, 0, 0]
      );
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('lets a swell finish rising while the band holds', () => {
    // The frame comes at 5 Hz whether or not the band moved. Re-aiming an
    // unchanged target restarted the ramp on the fall's constant, so §10's
    // rise "over about a second" took three (round-1 critic, #1599).
    const { engine, context } = boot();
    try {
      engine.applySelf(selfFrame({ fleetSig: 10 }));
      engine.onEchoTick();
      const { layers, pedal } = scoreNodes(engine);
      const top = layers[SCORE_LAYERS - 1]!;
      const before = { top: top.gain.writes.length, pedal: pedal.gain.writes.length };
      for (let tick = 101; tick < 106; tick++) {
        engine.applySelf(selfFrame({ tick, fleetSig: 80 }));
        engine.onEchoTick();
      }
      const topWrites = top.gain.writes.slice(before.top);
      assert.equal(topWrites.length, 1, 'five frames at one band wrote the layer more than once');
      const pedalWrites = pedal.gain.writes.slice(before.pedal);
      assert.equal(pedalWrites.length, 1, 'five frames at one band wrote the pedal more than once');
      // And the one write is a rise, for both: "the pedal rises with it".
      const rise = topWrites[0]!.timeConstant!;
      assert.equal(pedalWrites[0]!.timeConstant, rise);
      context.advance(PAST_THE_HOLD_S);
      engine.applySelf(selfFrame({ tick: 106, fleetSig: 10 }));
      engine.onEchoTick();
      assert.ok(
        top.gain.writes.at(-1)!.timeConstant! > rise,
        'the fall is no slower than the rise'
      );
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('closes a layer still falling on the crossfade when the fleet goes silent', () => {
    // Full plant, then hull creak: the top layer is aimed at 0 on the slow
    // fall. Going silent inside those three seconds must still close it on
    // §10's crossfade, though its target does not change (round-2 critic).
    const { engine, context } = boot();
    try {
      engine.applySelf(selfFrame({ fleetSig: 80 }));
      engine.onEchoTick();
      context.advance(PAST_THE_HOLD_S);
      engine.applySelf(selfFrame({ tick: 101, fleetSig: 10 }));
      engine.onEchoTick();
      const { layers } = scoreNodes(engine);
      const top = layers[SCORE_LAYERS - 1]!;
      const fall = top.gain.writes.at(-1)!.timeConstant!;
      engine.applySelf(selfFrame({ tick: 102, fleetSig: 10, silentRunning: true }));
      engine.onEchoTick();
      const close = top.gain.writes.at(-1)!;
      assert.equal(close.value, 0);
      assert.ok(close.timeConstant! < fall, 'the falling layer kept the slow fall');
      // And a held silence writes nothing further.
      const count = top.gain.writes.length;
      engine.applySelf(selfFrame({ tick: 103, fleetSig: 10, silentRunning: true }));
      engine.onEchoTick();
      assert.equal(top.gain.writes.length, count);
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('keeps only the pedal under Silent Running', () => {
    const { engine } = boot();
    try {
      engine.applySelf(selfFrame({ fleetSig: 50 }));
      engine.onEchoTick();
      engine.applySelf(selfFrame({ tick: 101, fleetSig: 5, silentRunning: true }));
      engine.onEchoTick();
      const { layers, pedal } = scoreNodes(engine);
      assert.equal(engine.scoreBand, -1);
      assert.ok(
        layers.every((layer) => layer.gain.target === 0),
        'a layer stayed open'
      );
      assert.equal(pedal.gain.target, PEDAL_LEVEL[0]);
      // The posture is not the quiet. Drives cut and a hull singing at 80, the
      // plant and the score are the meter's (§4), and so is the water.
      engine.applySelf(selfFrame({ tick: 102, fleetSig: 80, silentRunning: true }));
      engine.onEchoTick();
      assert.equal(engine.scoreBand, 3);
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('is rendered no further than it can be heard', () => {
    // Every phrase is composed in four layers whatever band the fleet is in, and
    // they were all wired to the bus for good: running silent, where all four are
    // shut, a third of the audio thread went on music that was off (#2229).
    const { engine, context } = boot();
    try {
      const open = (): number => {
        const { layers, pedal } = scoreNodes(engine);
        assert.ok(pedal.reaches(context.destination), 'the pedal is never shut in a match');
        return layers.filter((layer) => layer.reaches(context.destination)).length;
      };
      const { layers: built } = scoreNodes(engine);
      assert.ok(
        built.every((layer) => !layer.reaches(context.destination)),
        'a layer is rendered before there is a fleet to play for'
      );
      const at = (tick: number, over: Partial<SelfAudioFrame>): number => {
        // Twice, past the hold and then past the fade.
        for (const step of [0, 1]) {
          engine.applySelf(selfFrame({ tick: tick + step, ...over }));
          engine.onEchoTick();
          context.advance(12);
        }
        return open();
      };
      assert.equal(at(101, { fleetSig: 80 }), SCORE_LAYERS);
      assert.equal(at(201, { fleetSig: 30 }), 2);
      assert.equal(at(301, { fleetSig: 5, silentRunning: true }), 0);
      assert.equal(at(401, { fleetSig: 50 }), 3, 'and comes back with its band');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('composes off the tick, and silences what it queued when the engine goes', async () => {
    const { engine, context } = boot();
    try {
      engine.applySelf(selfFrame({ fleetSig: 40 }));
      engine.onEchoTick();
      assert.equal(engine.scorePartials, 0, 'a phrase was queued on the tick itself');
      // The first phrase is queued on the next turn of the event loop.
      await new Promise((resolve) => setTimeout(resolve, 5));
      assert.ok(engine.scorePartials > 0, 'no phrase was ever queued');
      const { layers } = scoreNodes(engine);
      const partials = context.nodes.filter(
        (node): node is StubOscillatorNode =>
          node instanceof StubOscillatorNode && layers.some((layer) => node.reaches(layer))
      );
      assert.equal(partials.length, engine.scorePartials);
      // Each was queued to stop at the end of its own envelope, seconds out.
      assert.ok(partials.every((osc) => (osc.stoppedAt ?? 0) > context.currentTime));
      await engine.destroy();
      assert.ok(
        partials.every((osc) => osc.stoppedAt === context.currentTime),
        'a queued partial would have played on into a closed engine'
      );
    } finally {
      uninstallHeadlessAudio();
    }
  });
});

describe('the audio engine: mono centres every pan, not just the contacts', () => {
  /**
   * docs/ui-ux.md §11: mono collapses every pan to centre. The mode used to
   * reach the contact mixer and nothing else, so the exposure strike, the
   * ping's returns and the tuned corridor still panned for the one listener
   * who had asked them not to (#1329). Each of those three is handed a hard
   * pan here, and so are the two sounds a vent makes, and every panner the
   * engine builds outside the contact mixer is read back.
   */
  function pansHeard(mode: 'mono' | 'stereo'): number[] {
    const { engine, context } = boot();
    try {
      const built = context.nodes.length;
      engine.setSpatialisation(mode);
      engine.applySelf(
        selfFrame({
          // Bearing 0 at yaw 0 is cos 0: hard right.
          events: [{ kind: SelfEventKind.Exposed, unitId: 11, bearing: 0 }],
          returns: [{ rangeM: 900, pan: -1 }],
          vent: { phase: HazardPhase.Warning, progress: 0.5, pan: -1, news: false },
          bursts: [{ pan: -1, near: 1, caught: false }],
        })
      );
      engine.applyTuned({
        shares: [],
        crystal: 1,
        riseM: 0,
        corridor: { pan: 1, rangeM: 400, hpFraction: 1 },
        ownCorridor: null,
        region: NOBODYS,
      });
      engine.onEchoTick();
      // A position is written when a sound is placed. A pan set once, as the
      // graph is built, is a side of something wide and claims no bearing.
      const pans = context.nodes
        .filter((node): node is StubStereoPannerNode => node instanceof StubStereoPannerNode)
        .filter((panner) => context.nodes.indexOf(panner) >= built || panner.pan.writes.length > 0)
        .map((panner) => panner.pan.target);
      if (mode === 'mono') assert.equal(engine.tunedMix?.corridorPan, 0, 'the mix reports it');
      return pans;
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  }

  it('pans the strike, the return, the corridor and a vent in stereo — the control', () => {
    const pans = pansHeard('stereo');
    // The strike and the corridor hard right, the return and both of a vent's hard left.
    assert.equal(pans.filter((pan) => pan === 1).length, 2, `pans were ${pans.join(', ')}`);
    assert.equal(pans.filter((pan) => pan === -1).length, 3, `pans were ${pans.join(', ')}`);
  });

  it('centres every one of them in mono', () => {
    const pans = pansHeard('mono');
    assert.equal(pans.length, 5, `one panner each, not ${pans.length}`);
    for (const pan of pans) assert.equal(pan, 0, `a voice sat at ${pan} in mono`);
  });

  it('folds the finished mix to one channel, so nothing with width gets past it', () => {
    // The water's two sides and a partial's tail have no position to centre.
    const { engine, context } = boot();
    try {
      const master = engine.graph!.master as unknown as StubAudioNode;
      const fold = master.outputs[0]!;
      assert.equal(master.outputs.length, 1, 'the mix leaves master by more than one way');
      assert.equal(fold.channelCountMode, 'explicit');
      assert.equal(fold.channelCount, 2);
      engine.setSpatialisation('mono');
      assert.equal(fold.channelCount, 1);
      engine.setSpatialisation('stereo');
      assert.equal(fold.channelCount, 2);
      assert.ok(fold.reaches(context.destination));
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });
});

/**
 * The device: got, lost and come back to (#2229).
 *
 * Every fault here was live with every test above green, because a stub context
 * was born running, never refused and never stopped its clock.
 */
describe('the audio engine: a device that is not always there', () => {
  const lit = (tick: number): SelfAudioFrame =>
    selfFrame({
      tick,
      events: [{ kind: SelfEventKind.Exposed, unitId: tick, bearing: 0 }],
      returns: [{ rangeM: 500, pan: 0 }],
    });
  const line = { voice: 'concern', speakerId: 'marr', text: 'Hold your depth.' } as const;

  it('keeps nothing for later while the clock is stopped', async () => {
    // §12 suspends a hidden tab and holds state, and the snapshots keep coming.
    // Each strike and line was placed on a clock that was not moving, so all of
    // them sounded together on the way back.
    const { engine, context } = boot();
    const cues = () => Object.values(engine.selfCuesFired).reduce((a, b) => a + b, 0);
    try {
      engine.applySelf(selfFrame());
      engine.applyContacts(contactFrame(2));
      engine.onEchoTick();
      // Two mines and two shots a snapshot apart: the second of each is waiting out the
      // first when the tab goes.
      const events = [{ kind: SelfEventKind.Fired, unitId: 1, bearing: 0 }];
      for (let i = 1; i <= 2; i++) {
        engine.applySelf(selfFrame({ tick: 100 + i, events, bangs: [{ pan: 0, near: 1 }] }));
        engine.onEchoTick();
      }
      assert.deepEqual(engine.selfCuesFired, { Fired: 2, Bang: 1 }, 'the premise');
      await context.suspend();
      context.resetLedger();
      for (let i = 1; i <= 50; i++) {
        engine.applySelf(lit(100 + i * 12));
        engine.applyContacts(contactFrame(2 + (i % 5), 100 + i * 12));
        engine.say(line, false);
        engine.onEchoTick();
      }
      // The match can end behind the tab, and its last line is hailed off the tick.
      engine.say(line, false);
      engine.hailNow();
      assert.equal(context.createdCount, 0, 'a hidden tab built sounds');
      assert.equal(context.ledger.scheduled, 0, 'and wrote parameters on a stopped clock');

      await context.resume();
      engine.onEchoTick();
      context.advance(1);
      engine.applySelf(selfFrame({ tick: 900 }));
      engine.onEchoTick();
      assert.equal(context.ledger.started, 0, 'a sound from while the tab was away');
      assert.equal(engine.speechCuesFired, 0, 'a line from while the tab was away');
      assert.equal(
        cues(),
        3,
        `a cue from while the tab was away (${JSON.stringify(engine.selfCuesFired)})`
      );
      // And the next thing to happen is heard as it always was.
      engine.applySelf(lit(1000));
      engine.onEchoTick();
      assert.equal(cues(), 4);
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('says a device a call has taken is not running, and asks for it back', async () => {
    const { engine, context } = boot();
    try {
      context.state = 'interrupted';
      assert.equal(engine.state, 'suspended', 'iOS’s own word for it read as running');
      await engine.unlock();
      assert.equal(engine.state, 'running');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('runs the fleet and the score down with the picture (§3)', () => {
    // No snapshot is coming to say how loud the fleet is, and the plant held at
    // its last level under the result card: at SIG 80, the loudest continuous
    // sound there is, for as long as the card stayed up.
    const { engine } = boot();
    try {
      engine.applySelf(selfFrame({ fleetSig: 80 }));
      engine.applyContacts(contactFrame(3));
      engine.onEchoTick();
      const self = engine.graph!.self as unknown as StubAudioNode;
      const bed = self.inputs.flatMap((node) => node.inputs).filter((n) => n.kind === 'GainNode');
      assert.ok(
        bed.some((node) => (node as StubGainNode).gain.target > 0),
        'the premise: the plant is running'
      );
      engine.releasePicture();
      assert.ok(
        bed.every((node) => (node as StubGainNode).gain.target === 0),
        'the plant held on under the result'
      );
      const music = engine.graph!.music as unknown as StubGainNode;
      assert.equal(music.gain.target, 1, 'and the score’s duck never lifted');
      const speech = engine.graph!.speech as unknown as StubGainNode;
      assert.equal(speech.gain.target, 1, 'nor the deciding line’s');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('lets a stopped voice out of the graph, delay loop and all', () => {
    // A loop still wired to the bus is still rendered, so an hour's contacts
    // were an hour's worth of voices the audio thread was paying for.
    const { engine, context } = boot();
    try {
      const built = context.nodes.length;
      const contact = engine.graph!.contact as unknown as StubAudioNode;
      for (let tick = 0; tick < 10; tick++) {
        engine.applyContacts({ tick: tick * 12, entries: [entry(tick + 1)] });
        engine.onEchoTick();
        context.advance(1 / SIM.ECHO_HZ);
      }
      engine.applyContacts({ tick: 200, entries: [] });
      engine.onEchoTick();
      assert.ok(contact.inputs.length > 0, 'the premise: a voice is still fading');
      context.advance(2);
      assert.equal(contact.inputs.length, 0, 'voices nobody can hear are still on the bus');
      const loops = context.nodes
        .slice(built)
        .filter((node) => node.outputs.some((out) => out.reaches(node)));
      assert.equal(loops.length, 0, 'a feedback loop outlived its voice');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('sounds a lock for every track that is acquired, voice or no voice', () => {
    // docs/invariants.md: the brackets close for all of them (EchoRenderer), and
    // the bus holds eight.
    const { engine, context } = boot();
    try {
      const contact = engine.graph!.contact as unknown as StubAudioNode;
      const tracks = Array.from({ length: MAX_CONTACT_VOICES + 4 }, (_, i) =>
        entry(i + 1, { tier: ResolutionTier.Track, lockInS: i * 0.12 })
      );
      engine.applyContacts({ tick: 100, entries: tracks });
      engine.onEchoTick();
      assert.equal(engine.activeContactVoices, MAX_CONTACT_VOICES);
      const locks = context.nodes
        .filter((node): node is StubOscillatorNode => node instanceof StubOscillatorNode)
        .filter((osc) => osc.frequency.value === 1480 && osc.reaches(contact));
      assert.deepEqual(
        locks.map((osc) => osc.startedAt),
        tracks.map((track) => track.lockInS)
      );
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('brings an echo in where its contact stands by then, and not at all once the picture is gone', () => {
    const { engine, context } = boot();
    try {
      const self = engine.graph!.self as unknown as StubAudioNode;
      const seen = (tick: number, bearing: number) =>
        engine.applyContacts({
          tick,
          entries: [entry(1, { tier: ResolutionTier.Track, bearing })],
        });
      const before = context.nodes.length;
      seen(100, 0);
      engine.applySelf(
        selfFrame({
          events: [{ kind: SelfEventKind.Ping, unitId: 11 }],
          returns: [{ rangeM: 850, pan: 1, contactId: 1 }],
        })
      );
      engine.onEchoTick();
      const echo = context.nodes
        .slice(before)
        .find(
          (node): node is StubStereoPannerNode =>
            node instanceof StubStereoPannerNode && node.reaches(self)
        )!;
      assert.equal(echo.pan.target, 1);
      // The player turns the camera round while the echoes come in.
      context.advance(1 / SIM.ECHO_HZ);
      seen(112, Math.PI);
      engine.onEchoTick();
      assert.equal(echo.pan.target, -1, 'it landed where the contact had been');
      engine.releasePicture();
      assert.equal(echo.reaches(self), false, 'and three seconds into the result card');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('says a crowd that arrives at once one after another, the best known first', () => {
    // A ping resolves everything in its radius on one tick. Built together the
    // voices ran in step and struck as one, 3 dB over the exposure strike.
    const { engine, context } = boot();
    try {
      const before = context.nodes.length;
      const entries = [
        entry(1, { tier: ResolutionTier.Contact, bearing: undefined, rangeM: undefined }),
        entry(2, { tier: ResolutionTier.Track }),
        entry(3),
        entry(4, { tier: ResolutionTier.Classification }),
      ];
      engine.applyContacts({ tick: 100, entries });
      engine.onEchoTick();
      const voices = context.nodes
        .slice(before)
        .filter((node): node is StubOscillatorNode => node instanceof StubOscillatorNode)
        .filter((osc) => osc.periodicWave !== null);
      assert.equal(voices.length, entries.length);
      const starts = new Set(voices.map((osc) => osc.startedAt));
      assert.equal(starts.size, entries.length, 'voices built on one tick run in step');

      const thumps = voices.map((osc) => {
        const level = osc.outputs[0] as StubGainNode;
        return level.gain.swells[0]!.at;
      });
      for (let i = 1; i < thumps.length; i++) {
        const gap = thumps[i]! - thumps[i - 1]!;
        assert.ok(
          Math.abs(gap - ARRIVAL_GAP_S) <= THUMP.SCATTER_S,
          `arrival ${i} came ${(gap * 1000).toFixed(0)} ms after the last`
        );
      }
      // The voices are built in the order they are owed, so the first is the track.
      assert.ok(thumps[0]! <= 0.03, '§2: a voice is heard inside 30 ms');
      const whole = (MAX_CONTACT_VOICES - 1) * ARRIVAL_GAP_S + THUMP.SCATTER_S;
      assert.ok(whole < 0.4, '§2: a full bus of them is heard before the last mark is drawn');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('builds the port’s engine without the match behind it', () => {
    const match = boot();
    const inMatch = match.context.createdCount;
    void match.engine.destroy();
    const context = installHeadlessAudio();
    const port = new AudioEngine('port');
    try {
      port.start();
      assert.ok(
        context.createdCount * 4 < inMatch,
        `${context.createdCount} nodes for a menu, ${inMatch} for a match`
      );
      port.applySelf(selfFrame());
      port.applyContacts(contactFrame(3));
      port.onEchoTick();
      port.releasePicture();
      assert.equal(port.activeContactVoices, 0);
      assert.equal(port.scoreBand, null);
    } finally {
      void port.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('goes out before it goes away', async () => {
    const { engine, context } = boot();
    const master = engine.graph!.master as unknown as StubGainNode;
    try {
      const leaving = engine.leave();
      assert.equal(master.gain.target, 0, 'cut off mid-wave, which is a click');
      assert.equal(context.state, 'running', 'the device went before the fade');
      await leaving;
      assert.equal(context.state, 'closed');
    } finally {
      uninstallHeadlessAudio();
    }
  });
});

describe('the audio engine: the interface cues (§12, #1600)', () => {
  /** The oscillators a call built, in creation order. */
  const oscillatorsBuilt = (context: HeadlessAudioContext, from: number): StubOscillatorNode[] =>
    context.nodes
      .slice(from)
      .filter((node): node is StubOscillatorNode => node instanceof StubOscillatorNode);

  it('is off by default, and off builds nothing', () => {
    const { engine, context } = boot();
    try {
      assert.equal(engine.interfaceCuesOn, false, 'off is the default — §1, a sound is the water');
      const before = context.createdCount;
      engine.interfaceCue('order');
      engine.interfaceCue('placed');
      engine.interfaceCue('refused');
      assert.equal(context.createdCount, before, 'no node for a cue switched off');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('taps on the ui bus alone, above the contact band', () => {
    const { engine, context } = boot();
    try {
      engine.setInterfaceCues(true);
      const graph = engine.graph!;
      const ui = graph.ui as unknown as StubAudioNode;
      for (const cue of ['order', 'placed', 'refused'] as const) {
        const from = context.nodes.length;
        engine.interfaceCue(cue);
        const built = oscillatorsBuilt(context, from);
        assert.equal(built.length, INTERFACE_CUE_TAPS[cue].length, `${cue}: one sine per tap`);
        for (const osc of built) {
          assert.equal(osc.type, 'sine', `${cue}: a sine, so its frequency is its spectrum`);
          assert.ok(osc.frequency.value > 160, `${cue}: ${osc.frequency.value} Hz is in the band`);
          assert.equal(hops(osc, ui), 2, `${cue}: through its own envelope to the ui bus`);
          for (const bus of BUSES.filter((name) => name !== 'ui')) {
            const other = graph[bus] as unknown as StubAudioNode;
            assert.equal(hops(osc, other), -1, `${cue}: reaches the ${bus} bus`);
          }
        }
      }
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('answers no click it could only answer late', async () => {
    // A clock that is stopped holds whatever is placed on it, and the tap would
    // come with the player's return.
    const { engine, context } = boot();
    try {
      engine.setInterfaceCues(true);
      await context.suspend();
      const before = context.createdCount;
      engine.interfaceCue('order');
      assert.equal(context.createdCount, before);
      await context.resume();
      engine.interfaceCue('order');
      assert.ok(context.createdCount > before, 'and the next one was dropped for the last');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });

  it('hears one gesture once, and two different cues both', () => {
    const { engine, context } = boot();
    try {
      engine.setInterfaceCues(true);
      const from = context.nodes.length;
      // A right-click that sends harvesters and their escort: two orders, one click.
      engine.interfaceCue('order');
      engine.interfaceCue('order');
      assert.equal(oscillatorsBuilt(context, from).length, 1, 'the second order was heard');
      // The held half of the same selection, refused on the same click.
      engine.interfaceCue('refused');
      assert.equal(oscillatorsBuilt(context, from).length, 3, 'the refusal was swallowed');
      context.advance(INTERFACE_CUE_GAP_S);
      engine.interfaceCue('order');
      assert.equal(oscillatorsBuilt(context, from).length, 4, 'the next click was swallowed');
    } finally {
      void engine.destroy();
      uninstallHeadlessAudio();
    }
  });
});

describe('the audio engine: no audio device at all', () => {
  it('stays playable in silence — docs/ui-ux.md §11', async () => {
    // A browser that refuses an AudioContext, or a platform without one. §11
    // makes full playability while muted a requirement, so every one of these
    // calls has to be a no-op rather than a throw.
    uninstallHeadlessAudio();
    const engine = new AudioEngine();

    engine.start();
    assert.equal(engine.state, 'idle', 'no context, no graph');
    assert.equal(engine.graph, null);
    assert.equal(engine.nextTickTime(), 0, 'and no clock to schedule against');

    engine.applyContacts(contactFrame(4));
    engine.applySelf(selfFrame({ events: [{ kind: SelfEventKind.Ping, unitId: 11 }] }));
    engine.applyMarks(new Map());
    engine.say({ voice: 'concern', speakerId: 'marr', text: 'Anyone there?' }, false);
    engine.setBusTrim('contact', 2);
    engine.setMasterVolume(0.3);
    engine.setSpatialisation('mono');
    engine.setInterfaceCues(true);
    engine.interfaceCue('order');
    engine.onEchoTick();

    assert.equal(engine.activeContactVoices, 0, 'nothing sounded, and nothing threw');
    assert.equal(engine.speechCuesFired, 0);
    assert.equal(engine.busTrim('contact'), 2, 'the settings are still remembered for later');
    assert.equal(engine.spatialisationMode, 'mono');
    await engine.destroy();
  });
});
