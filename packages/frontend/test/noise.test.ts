/**
 * The noise everything is made of, at whatever rate the device runs — docs/audio-direction.md
 * §12, "And is as loud on one device as on another" (#2261).
 *
 * The mix is measured at 48 kHz. What is held here is why the figures are true elsewhere: the
 * buffer makes up what the rate takes, once, and nothing built on it makes it up again.
 * `tools/audio-meter --rate 96000` is what reads the levels themselves.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  Biome,
  Faction,
  HazardPhase,
  ResolutionTier,
  SIM,
  registerOf,
  type MissionSpeaker,
} from '@echoes/shared';
import {
  HeadlessAudioContext,
  StubBufferSourceNode,
  StubGainNode,
  type AudioBufferLike,
} from './support/headlessAudio.ts';
import { ComplaintBed } from '../src/audio/complaintBed.ts';
import { ContactVoice } from '../src/audio/contactVoice.ts';
import { playBell } from '../src/audio/bells.ts';
import { playBang } from '../src/audio/chargeBang.ts';
import { playCrossing } from '../src/audio/crossing.ts';
import { StirBed, burstLevelFor, playEruption, stirMixFor } from '../src/audio/eruption.ts';
import { MarkBed } from '../src/audio/markBed.ts';
import { MenuBed } from '../src/audio/menuBed.ts';
import { createDrift, createNoiseSource, ensureNoiseBuffer } from '../src/audio/noise.ts';
import { SELF_BANDS, selfMixFor } from '../src/audio/selfNoise.ts';
import {
  SelfBed,
  SourBed,
  playBreakSilence,
  playExposure,
  playLoss,
  playOwnGuns,
  playPingTransmit,
  playUnderFire,
} from '../src/audio/selfVoice.ts';
import { playSounderCall } from '../src/audio/sounderCall.ts';
import { CAST, playHail } from '../src/audio/speechVoice.ts';
import { ToneBed } from '../src/audio/tone.ts';
import { StormBed, stormMixFor } from '../src/audio/storm.ts';
import { WaterBed, waterMixFor } from '../src/audio/waterBed.ts';

const MEASURED_AT = 48_000;
const RATES = [44_100, MEASURED_AT, 96_000, 192_000];

function rig(sampleRate: number) {
  const context = new HeadlessAudioContext();
  Object.defineProperty(context, 'sampleRate', { value: sampleRate });
  return {
    context,
    ctx: context as unknown as AudioContext,
    out: context.createGain() as unknown as AudioNode,
  };
}

/** What a source plays: its loudest sample, and its power. */
function read(source: AudioBufferSourceNode | null): { peak: number; power: number } {
  const data = (source!.buffer as unknown as AudioBufferLike).getChannelData(0);
  let [peak, sum] = [0, 0];
  for (const sample of data) {
    peak = Math.max(peak, Math.abs(sample));
    sum += sample * sample;
  }
  return { peak, power: sum / data.length };
}

const near = (value: number, wanted: number, what: string): void =>
  assert.ok(Math.abs(value / wanted - 1) < 0.02, `${what}: ${value} against ${wanted}`);

/** Everything that plays the noise, struck or stood up as the game does it. */
const PLAYERS: Record<string, (ctx: AudioContext, out: AudioNode) => void> = {
  water: (ctx, out) => {
    // And all that a region has in it, which is made of the same noise.
    const everywhere = { works: 1, hush: 0, shadow: 1, indraught: 1 };
    new WaterBed(ctx, out).update(waterMixFor([0.5, 0.5, 0, 0, 0, 0]), everywhere, 0);
  },
  residue: (ctx, out) => void new MarkBed(ctx, out),
  'failing ground': (ctx, out) => new ComplaintBed(ctx, out).update(3, 0),
  plant: (ctx, out) => {
    const bed = new SelfBed(ctx, out);
    for (const { maxSig } of SELF_BANDS) bed.update(selfMixFor(maxSig, false), 0);
  },
  lid: (ctx, out) => void new SourBed(ctx, out),
  stir: (ctx, out) => {
    const vent = { phase: HazardPhase.Warning, progress: 0.5, pan: 0, news: true };
    new StirBed(ctx, out).update(stirMixFor(vent), 0, true, 0);
  },
  storm: (ctx, out) => {
    const storm = { phase: HazardPhase.Active, progress: 0.5, pan: 0, news: true };
    new StormBed(ctx, out).update(stormMixFor(storm), 0, true, 0);
  },
  eruption: (ctx, out) =>
    playEruption(ctx, out, 2, 0, 1, burstLevelFor({ pan: 0, near: 1, caught: true }, 1)),
  bang: (ctx, out) => playBang(ctx, out, 2, 0, 1),
  bell: (ctx, out) => playBell(ctx, out, 2, { pan: 0, near: 1 }, { level: 1, cents: 0 }),
  crossing: (ctx, out) => playCrossing(ctx, out, 2),
  tone: (ctx, out) => new ToneBed(ctx, out).update(1, null, 0),
  loss: (ctx, out) => playLoss(ctx, out, 3),
  exposure: (ctx, out) => playExposure(ctx, out, 2, 0),
  'breaking silence': (ctx, out) => playBreakSilence(ctx, out, 2),
  blow: (ctx, out) => playUnderFire(ctx, out, 2),
  guns: (ctx, out) => playOwnGuns(ctx, out, 2, 3),
  ping: (ctx, out) => playPingTransmit(ctx, out, 2),
  sounder: (ctx, out) => playSounderCall(ctx, out, 2),
  contact: (ctx, out) => {
    // Ticked as the mixer does it, for long enough that each voice thumps or strikes. The
    // wash is Tier 2's and up, and a named navy's voice is another one again.
    const { Contact, Bearing, Classification } = ResolutionTier;
    const heard = [
      { tier: Contact },
      { tier: Bearing },
      ...[Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron].map(
        (faction) => ({ tier: Classification, faction })
      ),
    ];
    for (const each of heard) {
      const voice = new ContactVoice(ctx, out, 0.3);
      for (let now = 0; now < 6; now += 1 / SIM.ECHO_HZ) {
        voice.update({ ...each, biome: Biome.OpenWater, freshness: 1 }, now);
      }
    }
  },
  // Everybody there is, since what a signature is made of is the speaker's register's.
  lines: (ctx, out) => {
    for (const speakerId of Object.keys(CAST) as MissionSpeaker[]) {
      const line = { voice: registerOf(speakerId), speakerId };
      playHail(ctx, out, line, 0, { whisper: false, readingS: 2 });
    }
  },
  port: (ctx, out) => void new MenuBed(ctx, out, ensureNoiseBuffer(ctx)),
};

describe('the noise is as loud at every device rate (§12, #2261)', () => {
  it('has the same power in any band as it has at 48 kHz, where the mix was measured', () => {
    // White noise is even over everything up to half the rate, so power for each hertz of
    // that is what any filter over it lets through.
    const perHz = (rate: number): number =>
      read(createNoiseSource(rig(rate).ctx)).power / (rate / 2);
    const measured = perHz(MEASURED_AT);
    for (const rate of RATES) near(perHz(rate), measured, `${rate} Hz`);
  });

  it('is at 48 kHz what the mix was approved on', () => {
    const { peak, power } = read(createNoiseSource(rig(MEASURED_AT).ctx));
    assert.ok(peak <= 1 && peak > 0.99, `${peak}`);
    near(power, 1 / 3, 'evenly spread between -1 and 1');
  });

  it('walks no further on a faster device', () => {
    // A walk is noise played at a few samples a second. None of it is above hearing at any
    // rate, so raised with the rest every swell would run deeper and every wander wider.
    for (const rate of RATES) {
      const walk = createDrift(rig(rate).ctx, 0.5);
      const { peak, power } = read(walk);
      assert.ok(peak <= 1, `${rate} Hz: as far as ${peak}`);
      near(power, 1 / 3, `${rate} Hz`);
      near(walk!.playbackRate.value * rate, 0.5, 'samples a second');
    }
  });

  it('turns over for an hour before a walk comes round again', () => {
    const { length } = createDrift(rig(MEASURED_AT).ctx, 1)!.buffer!;
    const FASTEST_HZ = 13;
    assert.ok(length / FASTEST_HZ > 3600, `${length} samples`);
  });

  for (const [name, play] of Object.entries(PLAYERS)) {
    it(`and is raised nowhere else: ${name}`, () => {
      const levels = (rate: number): number[] => {
        const { context, ctx, out } = rig(rate);
        play(ctx, out);
        assert.ok(
          context.nodes.some((node) => node instanceof StubBufferSourceNode),
          'plays no noise'
        );
        return context.nodes.flatMap((node) =>
          node instanceof StubGainNode
            ? [node.gain.value, ...node.gain.writes.map((write) => write.value)]
            : []
        );
      };
      assert.deepEqual(levels(96_000), levels(MEASURED_AT));
    });
  }
});
