/**
 * Your own loudness, and what wins when several things sound at once (#103).
 *
 * Two rules are asserted here, both from docs/audio-direction.md, and both of
 * the kind that a refactor gets subtly backwards without any test noticing:
 *
 * - §4's **being loud makes you deaf**. The world bus attenuates as your own
 *   SIG climbs, and Silent Running *inverts* the whole scale. The inversion is
 *   the sales pitch for the mechanic, so it is the thing worth pinning down.
 * - §2's **Precedence Law**, in both of its halves: the ear beats the eye in
 *   time, and the exposure cue beats everything in level.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVE_SONAR,
  BellCall,
  Faction,
  LID,
  PERSISTENCE,
  SILENT_RUNNING,
  HazardPhase,
  SIM,
  SelfEventKind,
  UNIT_STATS,
  mineCapFor,
  type SelfEvent,
  type ToneInterval,
} from '@echoes/shared';
import {
  BED_TRIM,
  SELF_BANDS,
  SILENT_MIX,
  SOUR_MIX,
  bandFor,
  isQuiet,
  selfMixFor,
  sourMixFor,
} from '../src/audio/selfNoise.ts';
import {
  BUS_PRIORITY,
  PRECEDENCE_MS,
  duckFor,
  louderRung,
  markOpacity,
  precedenceTiming,
} from '../src/audio/precedence.ts';
import {
  OWN_GUNS_GAP_S,
  SelfMixer,
  returnDelayS,
  type SelfAudioFrame,
  type SelfSink,
} from '../src/audio/selfMixer.ts';
import type { SelfMix, SourMix } from '../src/audio/selfNoise.ts';
import { REPLY_LAG_S, type ToneHeard, type ToneStop } from '../src/audio/tone.ts';
import { TOLL_S, type BellHeard, type BellsHeard } from '../src/audio/bells.ts';
import { BANG_GAP_S, type BangHeard } from '../src/audio/chargeBang.ts';
import { CROSSING_S } from '../src/audio/crossing.ts';
import type { BurstHeard, StirInput } from '../src/audio/eruption.ts';
import { EXPOSURE_TAIL_S, PING_RETURN_WINDOW_S } from '../src/audio/selfVoice.ts';
import { SOUNDER_CALL_S } from '../src/audio/sounderCall.ts';

function recorder() {
  const calls: string[] = [];
  const worldGains: number[] = [];
  const worldRamps: number[] = [];
  const returns: { at: number; pan: number; near: number; contactId?: number }[] = [];
  const guns: { at: number; guns: number }[] = [];
  const sourMixes: SourMix[] = [];
  const stirs: { gain: number; pan: number; news: boolean }[] = [];
  const storms: { gain: number; pan: number; news: boolean }[] = [];
  const bursts: BurstHeard[] = [];
  const burstLevels: number[] = [];
  const bangs: ({ at: number } & BangHeard)[] = [];
  const bells: ({ at: number } & BellHeard)[] = [];
  const beds: SelfMix[] = [];
  const tones: { gain: number; stop: ToneStop; interval?: ToneInterval }[] = [];
  const replies: number[] = [];
  const answers: (ToneInterval | undefined)[] = [];
  const sink: SelfSink = {
    bed: (mix) => {
      calls.push('bed');
      beds.push(mix);
    },
    world: (gain, _now, rampS) => {
      worldGains.push(gain);
      worldRamps.push(rampS);
    },
    transmit: () => calls.push('transmit'),
    routinePing: () => calls.push('routinePing'),
    ret: (at, pan, near, contactId) => returns.push({ at, pan, near, contactId }),
    ownGuns: (at, count) => guns.push({ at, guns: count }),
    exposure: () => calls.push('exposure'),
    breakSilence: () => calls.push('breakSilence'),
    underFire: () => calls.push('underFire'),
    loss: () => calls.push('loss'),
    bang: (at, bang) => bangs.push({ at, ...bang }),
    bell: (at, bell) => bells.push({ at, ...bell }),
    tone: (gain, stop, _now, interval) => tones.push({ gain, stop, interval }),
    reply: (at, interval) => {
      replies.push(at);
      answers.push(interval);
    },
    crossing: () => calls.push('crossing'),
    sounderCall: () => calls.push('sounderCall'),
    notice: () => calls.push('notice'),
    sour: (mix) => sourMixes.push(mix),
    sourBite: () => calls.push('sourBite'),
    stir: ({ gain }, pan, news) => stirs.push({ gain, pan, news }),
    storm: ({ gain }, pan, news) => storms.push({ gain, pan, news }),
    eruption: (_at, burst, level) => {
      bursts.push(burst);
      burstLevels.push(level);
    },
  };
  return {
    sink,
    calls,
    worldGains,
    worldRamps,
    returns,
    guns,
    sourMixes,
    stirs,
    storms,
    bursts,
    burstLevels,
    bangs,
    bells,
    beds,
    tones,
    replies,
    answers,
  };
}

function frame(over: Partial<SelfAudioFrame> = {}): SelfAudioFrame {
  return {
    tick: 0,
    fleetSig: 30,
    silentRunning: false,
    sourS: 0,
    events: [],
    returns: [],
    yawRad: 0,
    ...over,
  };
}

const event = (kind: SelfEventKind, unitId = 1, bearing?: number): SelfEvent =>
  bearing === undefined ? { kind, unitId } : { kind, unitId, bearing };

/** A picket's set going round, as the server tells it apart from an order. */
const routine = (unitId: number): SelfEvent => ({
  kind: SelfEventKind.Ping,
  unitId,
  routine: true,
});

describe('self-noise bands', () => {
  it('attenuates the world bus as your own SIG climbs', () => {
    // §4's table, read as the claim it makes: quiet leaves the world open,
    // loud does not.
    assert.equal(selfMixFor(10, false).worldGain, 1);
    assert.equal(selfMixFor(30, false).worldGain, 1);
    assert.ok(selfMixFor(50, false).worldGain < 1, 'SIG 50 starts to drown you out');
    assert.ok(
      selfMixFor(80, false).worldGain < selfMixFor(50, false).worldGain,
      'SIG 80 is worse than SIG 50'
    );
  });

  it('makes the bed louder as the plant works harder', () => {
    let previous = 0;
    for (const band of SELF_BANDS) {
      assert.ok(band.selfGain > previous, `${band.label} is louder than the band below it`);
      previous = band.selfGain;
    }
  });

  it('inverts the scale under Silent Running', () => {
    // The whole point of §4's last paragraph: you got quieter, so the world
    // got louder. Asserted against the loudest ordinary band, because that is
    // the transition a player actually makes when they go silent.
    const loud = selfMixFor(80, false);
    const silent = selfMixFor(80, true);

    assert.ok(silent.selfGain < loud.selfGain, 'the self bed drops');
    assert.ok(silent.worldGain > loud.worldGain, 'the world opens');
    assert.ok(silent.worldGain > 1, 'the world opens past its resting level');
    assert.equal(silent.selfGain, SILENT_MIX.SELF_GAIN * BED_TRIM);
    assert.equal(silent.worldGain, SILENT_MIX.WORLD_GAIN);
  });

  it('keeps running silent quieter than standing still, at every SIG', () => {
    // The trap BED_TRIM opens and this closes (#663). SILENT_MIX.SELF_GAIN is
    // an *absolute* level where the bands are a scale, so a trim applied to
    // one and not the other eventually has going silent come out louder than
    // sitting at idle — the inversion running backwards, which would be the
    // worst bug §4 could have. The trim is applied to both; this is what says
    // so, and it says it across the whole scale rather than at one SIG.
    for (let sig = 0; sig <= 100; sig += 5) {
      assert.ok(
        selfMixFor(sig, true).selfGain < selfMixFor(sig, false).selfGain,
        `running silent at SIG ${sig} is not quieter than running loud`
      );
    }
  });

  it('leaves the scale of §4 alone while moving its level', () => {
    // The trim is one number over the whole table, so the *steps* between the
    // bands — which are what §4 specifies — come out of it untouched. A trim
    // that had been spent band by band would have quietly reshaped the scale
    // while claiming only to lower it.
    const ratio = (a: number, b: number): number => a / b;
    for (let i = 1; i < SELF_BANDS.length; i++) {
      const authored = ratio(SELF_BANDS[i]!.selfGain, SELF_BANDS[i - 1]!.selfGain);
      const mixed = ratio(
        selfMixFor(SELF_BANDS[i]!.maxSig, false).selfGain,
        selfMixFor(SELF_BANDS[i - 1]!.maxSig, false).selfGain
      );
      assert.ok(
        Math.abs(authored - mixed) < 1e-9,
        `the step into ${SELF_BANDS[i]!.label} moved: ${authored} authored, ${mixed} mixed`
      );
    }
  });

  it('climbs into its last two rows rather than stepping up to them', () => {
    // A harvester sails at SIG 40 and cuts at 45, and a Consortium fleet is at 64 for a
    // Caisson in it and at 68 while a harvester cuts at Overburden. Stepped over, the
    // floor of the mix rose and fell with each of them, with no fight on.
    const at = (sig: number) => selfMixFor(sig, false);
    const upDb = (from: number, to: number): number =>
      20 * Math.log10(at(to).selfGain / at(from).selfGain);
    assert.ok(upDb(40, 45) < 2, `a harvester at work is ${upDb(40, 45).toFixed(1)} dB of plant`);
    assert.ok(upDb(64, 68) < 1);
    for (const row of [2, 3]) {
      const band = SELF_BANDS[row]!;
      const edge = SELF_BANDS[row - 1]!.maxSig;
      assert.equal(at(edge + 1).label, band.label, 'the row still turns at its edge');
      assert.ok(at(edge + 1).layers.stroke === band.layers.stroke, 'and its strokes with it');
      for (let sig = edge + 1; sig <= band.maxSig; sig++) {
        const [was, is] = [at(sig - 1), at(sig)];
        assert.ok(is.selfGain >= was.selfGain && is.cutoffHz >= was.cutoffHz, `SIG ${sig}`);
        assert.ok(is.layers.cavitation >= was.layers.cavitation, `SIG ${sig}`);
        assert.ok(is.layers.rattle >= was.layers.rattle, `SIG ${sig}`);
      }
      const top = at(band.maxSig);
      assert.deepEqual(top.layers, band.layers, '§4’s row is what it comes to');
      assert.equal(top.selfGain, band.selfGain * BED_TRIM);
    }
    const [first, last] = [at(66).layers.cavitation, at(100).layers.cavitation];
    assert.ok(first > 0 && first < last / 3, 'the roar is all there at once');
  });

  it('goes narrow as well as quiet when running silent', () => {
    // Silent Running is a shut-down plant, not a turned-down one.
    assert.ok(selfMixFor(80, true).cutoffHz < selfMixFor(80, false).cutoffHz);
    assert.equal(selfMixFor(80, true).rateHz, 0, 'no machinery rhythm while silent');
  });

  it('never falls off the end of the table', () => {
    assert.equal(bandFor(0).label, SELF_BANDS[0]!.label);
    assert.equal(bandFor(100).label, SELF_BANDS[SELF_BANDS.length - 1]!.label);
    assert.equal(bandFor(1000).label, SELF_BANDS[SELF_BANDS.length - 1]!.label);
  });
});

describe('precedence law, in time', () => {
  it('lets the ear beat the eye', () => {
    // The law itself: a voice starts before any mark is visible at all.
    assert.ok(PRECEDENCE_MS.VOICE_ONSET < PRECEDENCE_MS.MINIMAP_FADE_START);
    assert.ok(PRECEDENCE_MS.MINIMAP_FADE_START < PRECEDENCE_MS.WORLD_FADE_START);
    assert.ok(PRECEDENCE_MS.WORLD_FADE_START < PRECEDENCE_MS.MINIMAP_FADE_FULL);
  });

  it('keeps a mark invisible until its fade-in begins', () => {
    assert.equal(markOpacity(0, 150, 400), 0);
    assert.equal(markOpacity(150, 150, 400), 0);
    assert.equal(markOpacity(275, 150, 400), 0.5);
    assert.equal(markOpacity(400, 150, 400), 1);
    assert.equal(markOpacity(9000, 150, 400), 1);
  });

  it('inverts the law under the visual-first preset', () => {
    // §11: "one toggle, no other behavioural change" — marks arrive at 30 ms
    // and audio follows.
    const visual = precedenceTiming('visual-first');
    assert.ok(visual.MINIMAP_FADE_FULL <= PRECEDENCE_MS.VOICE_ONSET);
    assert.equal(precedenceTiming('ear-first'), PRECEDENCE_MS);
  });
});

describe('precedence law, in level', () => {
  it('puts exposure at the top and music at the bottom', () => {
    assert.equal(BUS_PRIORITY[0], 'self-exposure');
    assert.equal(BUS_PRIORITY[BUS_PRIORITY.length - 1], 'music');
  });

  it('never ducks a rung at or above the one that is sounding', () => {
    // The rule the exposure cue depends on: it arrives with a contact, and
    // both are information the player is owed.
    assert.equal(duckFor('self-exposure', 'self-exposure'), 1);
    assert.equal(duckFor('contact', 'self-exposure'), 1 * duckFor('contact', 'self-exposure'));
    assert.equal(duckFor('contact', 'contact'), 1);
    assert.equal(duckFor('self-exposure', 'contact'), 1);
    assert.equal(duckFor('contact', 'music'), 1);
  });

  it('ducks harder the further down the chain a rung sits', () => {
    const contact = duckFor('contact', 'self-exposure');
    const music = duckFor('music', 'self-exposure');
    assert.ok(contact < 1);
    assert.ok(music < contact, 'music gives way before contacts do');
    assert.ok(music > 0, 'and is never silenced outright');
  });

  it('does nothing when nothing is sounding', () => {
    for (const rung of BUS_PRIORITY) assert.equal(duckFor(rung, null), 1);
  });

  it("seats speech under contacts and over the player's own noise (§13)", () => {
    // Information outranks a voice, and a voice outranks atmosphere: a
    // contact arriving mid-sentence dips the speaker, a ping under a line
    // does not.
    assert.deepEqual(BUS_PRIORITY, [
      'self-exposure',
      'contact',
      'speech',
      'self',
      'world',
      'music',
    ]);
    assert.ok(duckFor('speech', 'contact') < 1, 'a contact dips a line');
    assert.ok(duckFor('speech', 'self-exposure') < duckFor('speech', 'contact'), 'exposure more');
    assert.equal(duckFor('speech', 'self'), 1, 'your own ping does not dip a line');
    assert.equal(duckFor('contact', 'speech'), 1, 'a line never dips a contact');
    assert.ok(duckFor('music', 'speech') < 1, 'a line dips the score');
  });

  it('lets a line press down the score and nothing the water needs', () => {
    // The two deliberate 1s in the table. The world bus carries §5's Sounder
    // call, the warning the mix promises never to bury; the self bus carries
    // the exposure strike and the ping, the top of the chain. A voice sits
    // over both rather than under either.
    assert.equal(duckFor('world', 'speech'), 1);
    assert.equal(duckFor('self', 'speech'), 1);
    assert.equal(duckFor('music', 'speech'), 0.5);
  });

  it('kept every dip that predates the speech rung', () => {
    // The table replaced step arithmetic, and the one thing the replacement
    // was not allowed to do was move a value nobody argued for moving: with
    // speech in between, self would have gone from one step under a contact
    // to two, and from a recoverable dip to a decisive one.
    assert.equal(duckFor('contact', 'self-exposure'), 0.55);
    assert.equal(duckFor('music', 'self-exposure'), 0.3);
    assert.equal(duckFor('self', 'contact'), 0.55);
    assert.equal(duckFor('world', 'contact'), 0.3);
    assert.equal(duckFor('world', 'self'), 0.55);
    assert.equal(duckFor('music', 'self'), 0.3);
    assert.equal(duckFor('music', 'world'), 0.55);
  });

  it('resolves two claims on the chain to the louder one', () => {
    // The engine holds the self mixer's cue and a line still being read at
    // once, and writes the chain for whichever ranks higher.
    assert.equal(louderRung(null, null), null);
    assert.equal(louderRung('speech', null), 'speech');
    assert.equal(louderRung(null, 'self'), 'self');
    assert.equal(louderRung('self', 'speech'), 'speech');
    assert.equal(louderRung('speech', 'contact'), 'contact');
    assert.equal(louderRung('self-exposure', 'speech'), 'self-exposure');
  });
});

describe('self mixer', () => {
  it('multiplies own-noise attenuation with the precedence duck', () => {
    // A player at SIG 80 who is *also* being lit should hear the world at the
    // product of both rules, not at whichever ran last.
    const { sink, worldGains } = recorder();
    const mixer = new SelfMixer(sink);

    // Since #707 the write is `applyChain`, called by the engine after
    // `update` has voiced the tick's events, so the strike and the duck land
    // together rather than an Echo tick apart.
    mixer.update(frame({ fleetSig: 80 }), 0);
    mixer.applyChain(null, 0);
    const loudOnly = worldGains[worldGains.length - 1]!;

    mixer.update(frame({ tick: 1, fleetSig: 80, events: [event(SelfEventKind.Exposed, 1, 0)] }), 1);
    mixer.applyChain(null, 1);
    const loudAndLit = worldGains[worldGains.length - 1]!;

    assert.ok(loudAndLit < loudOnly, `${loudAndLit} should be under ${loudOnly}`);
    assert.ok(Math.abs(loudAndLit - loudOnly * duckFor('world', 'self-exposure')) < 1e-9);
  });

  it('takes the chain claim the engine hands it, and the louder of the two', () => {
    // #707: a live contact is a claim on the chain that this mixer cannot see
    // for itself, and §13's row says it ducks the world to 0.3. Handed in
    // rather than inferred — the contact mixer owns the question of whether a
    // voice is sounding.
    const { sink, worldGains } = recorder();
    const mixer = new SelfMixer(sink);

    mixer.update(frame({ fleetSig: 10 }), 0);
    mixer.applyChain(null, 0);
    const quiet = worldGains[worldGains.length - 1]!;

    mixer.applyChain('contact', 0.2);
    const underContact = worldGains[worldGains.length - 1]!;
    assert.ok(
      Math.abs(underContact - quiet * duckFor('world', 'contact')) < 1e-9,
      `${underContact} is not the world at §13's contact row`
    );

    // An own cue and a contact at once resolve to the louder rung, which is
    // the contact: information outranks the player's own noise.
    mixer.update(frame({ tick: 1, fleetSig: 10, events: [event(SelfEventKind.Ping, 1)] }), 1);
    mixer.applyChain('contact', 1);
    const both = worldGains[worldGains.length - 1]!;
    assert.ok(
      Math.abs(both - quiet * duckFor('world', 'contact')) < 1e-9,
      `${both} took the own cue's 0.55 rather than the contact's 0.3`
    );
  });

  it('fires each server event exactly once', () => {
    const { sink, calls } = recorder();
    const mixer = new SelfMixer(sink);
    const events = [event(SelfEventKind.Ping), event(SelfEventKind.BreakSilence, 2)];

    mixer.update(frame({ tick: 4, events }), 0);
    // Same tick redelivered — a resend must not double-slam the door.
    mixer.update(frame({ tick: 4, events }), 0.2);

    assert.equal(calls.filter((c) => c === 'transmit').length, 1);
    assert.equal(calls.filter((c) => c === 'breakSilence').length, 1);
  });

  it('lets exposure hold the top rung against a later cue', () => {
    const { sink } = recorder();
    const mixer = new SelfMixer(sink);
    mixer.update(frame({ tick: 1, events: [event(SelfEventKind.Exposed, 1, 0)] }), 0);
    assert.equal(mixer.rungAt(0), 'self-exposure');

    // Pressing ping while being lit must not stop the door slamming.
    mixer.update(frame({ tick: 2, events: [event(SelfEventKind.Ping, 3)] }), 0.3);
    assert.equal(mixer.rungAt(0.3), 'self-exposure');
  });

  it('goes on holding the water for a ping sent under a strike, once the strike is over', () => {
    // The strike's claim is over long before the ping's. With one claim between them
    // the ping was dropped, and its last echoes came back under a plant at full level.
    const { sink } = recorder();
    const mixer = new SelfMixer(sink);
    mixer.update(frame({ tick: 1, events: [event(SelfEventKind.Exposed, 1, 0)] }), 0);
    mixer.update(
      frame({
        tick: 2,
        events: [event(SelfEventKind.Ping, 3)],
        returns: [{ rangeM: 850, pan: 0 }],
      }),
      0.4
    );
    assert.equal(mixer.rungAt(0.9), 'self-exposure');
    assert.equal(mixer.rungAt(2.6), 'self', 'the last echo is still to come');
    assert.equal(mixer.rungAt(4), null);
  });

  it('gives the mix back while the strike’s tail is still sounding', () => {
    // Held down for as long as the tail, there was a second with nothing in it, in
    // the moment a player most needs to hear what is near.
    const mixer = new SelfMixer(recorder().sink);
    mixer.update(frame({ tick: 1, events: [event(SelfEventKind.Exposed, 1, 0)] }), 0);
    assert.equal(mixer.rungAt(0.5), 'self-exposure');
    assert.equal(mixer.rungAt(EXPOSURE_TAIL_S * 0.6), null);
  });

  it('releases the top rung once the cue has run its course', () => {
    const { sink } = recorder();
    const mixer = new SelfMixer(sink);
    mixer.update(frame({ tick: 1, events: [event(SelfEventKind.Exposed, 1, 0)] }), 0);
    mixer.update(frame({ tick: 2 }), 10);
    assert.equal(mixer.rungAt(10), null);
  });

  it('orders ping returns by range across the three-second window', () => {
    const { sink, returns } = recorder();
    const mixer = new SelfMixer(sink);
    mixer.update(
      frame({
        returns: [
          { rangeM: 900, pan: 1 },
          { rangeM: 100, pan: -1 },
          { rangeM: 450, pan: 0 },
        ],
      }),
      0
    );

    assert.equal(returns.length, 3);
    // Near returns first: "the player literally hears the sweep resolve the
    // map", and the ordering is the whole of that information.
    const byTime = [...returns].sort((a, b) => a.at - b.at);
    assert.deepEqual(
      byTime.map((r) => r.pan),
      [-1, 0, 1]
    );
    assert.ok(byTime[byTime.length - 1]!.at <= PING_RETURN_WINDOW_S + 1e-9);
  });

  it('brings each echo back when its range says, whatever else the ping found', () => {
    // §5: "ordered by range so near contacts return first". Spread against the
    // furthest thing found, a lone contact came back at three seconds whether it
    // was at 850 m or at 50, and the delay said nothing (#2229).
    const alone = (rangeM: number): number => {
      const { sink, returns } = recorder();
      new SelfMixer(sink).update(frame({ returns: [{ rangeM, pan: 0 }] }), 0);
      return returns[0]!.at;
    };
    const { sink, returns } = recorder();
    new SelfMixer(sink).update(
      frame({
        returns: [
          { rangeM: 100, pan: 0 },
          { rangeM: 850, pan: 0 },
        ],
      }),
      0
    );
    assert.equal(alone(100), returns[0]!.at, 'a near contact’s echo moved for a far one’s');
    assert.ok(alone(100) < 1 && alone(850) > 2.5, `${alone(100)} s and ${alone(850)} s`);
    assert.ok(alone(850) <= PING_RETURN_WINDOW_S);
    assert.equal(returnDelayS(ACTIVE_SONAR.REVEAL_RADIUS_M), PING_RETURN_WINDOW_S);
    assert.ok(returns[0]!.near > returns[1]!.near, 'and near ones are heard to be near');
  });

  it('holds the water down until the last echo is in', () => {
    // A ping is SIG 95, so its own returns come back into full plant.
    const { sink } = recorder();
    const mixer = new SelfMixer(sink);
    mixer.update(
      frame({ events: [event(SelfEventKind.Ping)], returns: [{ rangeM: 850, pan: 0 }] }),
      0
    );
    mixer.update(frame({ tick: 12 }), 2.4);
    assert.equal(mixer.rungAt(2.4), 'self');
    mixer.update(frame({ tick: 24 }), 3.4);
    assert.equal(mixer.rungAt(3.4), null);
  });

  it('never lets a second cue cut short the claim of the first', () => {
    const { sink } = recorder();
    const mixer = new SelfMixer(sink);
    mixer.update(frame({ tick: 1, events: [event(SelfEventKind.Ping)] }), 0);
    mixer.update(frame({ tick: 13, events: [event(SelfEventKind.Damaged, 4)] }), 0.2);
    mixer.update(frame({ tick: 25 }), 1.2);
    assert.equal(mixer.rungAt(1.2), 'self', 'a knock let the water up over the ping');
  });

  it('schedules nothing when no ping is resolving', () => {
    const { sink, returns } = recorder();
    new SelfMixer(sink).update(frame(), 0);
    assert.equal(returns.length, 0);
  });
});

describe('one cue for one thing that happened (#2229)', () => {
  it('sounds each kind once a tick, however many hulls it happened to', () => {
    // §4 states it for the bite: six copies of one sound at one instant are one
    // piece of news at six times the amplitude. An ambush is four hulls breaking
    // silence together, and it came out 11 dB over one.
    const { sink, calls } = recorder();
    const mixer = new SelfMixer(sink);
    const kinds = [
      [SelfEventKind.BreakSilence, 'breakSilence'],
      [SelfEventKind.Ping, 'transmit'],
      [SelfEventKind.Damaged, 'underFire'],
      [SelfEventKind.SourBleed, 'sourBite'],
      [SelfEventKind.HarvesterIdle, 'notice'],
      [SelfEventKind.Lost, 'loss'],
    ] as const;
    const events = kinds.flatMap(([kind]) => [1, 2, 3, 4].map((unitId) => event(kind, unitId)));
    // Two pickets that have fallen into step stay in step, their cadence being
    // fixed, and neither may use up the ping that was asked for.
    mixer.update(frame({ tick: 12, events: [routine(8), routine(9), ...events] }), 0);
    for (const cue of [...kinds.map(([, each]) => each), 'routinePing']) {
      assert.equal(calls.filter((call) => call === cue).length, 1, `${cue}, several hulls`);
    }
  });

  it('sounds an ambush once, though the hulls come out of it one at a time', () => {
    // Those that have to close first break silence a snapshot or two apart, and
    // eight in a row was one unbroken slam.
    const { sink, calls } = recorder();
    const mixer = new SelfMixer(sink);
    for (let i = 0; i < 6; i++) {
      const events = [event(SelfEventKind.BreakSilence, i)];
      mixer.update(frame({ tick: 12 * (i + 1), events }), i / SIM.ECHO_HZ);
    }
    assert.equal(calls.filter((call) => call === 'breakSilence').length, 1);
    // And the next one, a while later, is another.
    mixer.update(frame({ tick: 300, events: [event(SelfEventKind.BreakSilence, 9)] }), 5);
    assert.equal(calls.filter((call) => call === 'breakSilence').length, 2);
  });

  it('sounds a loss through the engagement the hull died in, and once for a run of them', () => {
    // Of 592 hulls and buildings lost in nine counted matches, 545 went on a hit whose
    // knock the fight had already spent (#2233).
    const { sink, calls } = recorder();
    const mixer = new SelfMixer(sink);
    const losses = (): number => calls.filter((call) => call === 'loss').length;
    mixer.update(frame({ tick: 12, events: [event(SelfEventKind.Damaged, 1)] }), 0);
    const end = [event(SelfEventKind.Damaged, 1), event(SelfEventKind.Lost, 1)];
    mixer.update(frame({ tick: 24, events: end }), 0.2);
    assert.equal(calls.filter((call) => call === 'underFire').length, 1);
    assert.equal(losses(), 1);
    assert.equal(mixer.rungAt(1), 'self', 'and the water stands back for it');
    mixer.update(frame({ tick: 72, events: [event(SelfEventKind.Lost, 2)] }), 1);
    assert.equal(losses(), 1, 'while it is still sounding, the next is the same');
    mixer.update(frame({ tick: 180, events: [event(SelfEventKind.Lost, 3)] }), 2.8);
    assert.equal(losses(), 2);
  });

  it('holds a band a moment after the fleet leaves it, and takes a louder one at once', () => {
    // §4's bands are read off a maximum, and two hulls at 40 and 45 changed the
    // plant, the water and the score five times a second.
    const labels: string[] = [];
    const { sink } = recorder();
    const mixer = new SelfMixer({ ...sink, bed: (mix) => labels.push(mix.label) });
    const at = (tick: number, fleetSig: number): string => {
      mixer.update(frame({ tick: tick * 12, fleetSig }), tick / SIM.ECHO_HZ);
      return labels.at(-1)!;
    };
    for (let tick = 0; tick < 25; tick++) at(tick, tick % 2 === 0 ? 40 : 45);
    assert.deepEqual([...new Set(labels.slice(1))], ['machinery'], 'the plant stuttered');
    assert.equal(at(26, 90), 'full plant', 'louder waits for nothing');
    assert.equal(at(27, 10), 'full plant');
    assert.equal(mixer.heardSig, 90, 'and the score is told the same');
    assert.equal(at(27 + 2 * SIM.ECHO_HZ, 10), 'hull creak');
  });

  it('winds down, inside a band and out of one, so that a fight is not a pump', () => {
    // A gun is twenty or so of SIG for two seconds, and the last two rows go up with it.
    // Let go of as fast, a fleet that idles in full plant pumps the whole mix with it.
    const { sink } = recorder();
    const mixer = new SelfMixer(sink);
    const at = (now: number, fleetSig: number): number => {
      mixer.update(frame({ tick: Math.round(now * SIM.TICK_HZ), fleetSig }), now);
      return mixer.heardSig;
    };
    at(0, 68);
    assert.equal(at(1, 89), 89, 'louder waits for nothing');
    const [soon, later] = [at(2, 68), at(4, 68)];
    assert.ok(soon > 84 && later < soon - 4, `${soon} a second on, and ${later} after three`);
    assert.equal(at(12, 68), 68, 'and it gets there');
    // Out of the band altogether, it is the one below from the top of it.
    at(13, 89);
    assert.equal(at(14.4, 45), 89, 'the premise: the band is held');
    assert.equal(at(14.6, 45), 65);
    assert.ok(at(15.6, 45) < 65);
    assert.equal(at(25, 45), 45);
  });

  it('hears the player’s own guns, a broadside as one heavy sound', () => {
    // Nothing had voiced them. §1's third law is that your own noise is audible
    // to you, and a gun is the loudest thing most hulls do.
    const { sink, guns } = recorder();
    const mixer = new SelfMixer(sink);
    const shots = (n: number) =>
      Array.from({ length: n }, (_, unitId) => event(SelfEventKind.Fired, unitId, 0.4));
    mixer.update(frame({ tick: 12, events: shots(3) }), 0);
    assert.equal(guns.length, 1);
    assert.equal(guns[0]!.guns, 3);
    assert.ok(guns[0]!.at < 1 / SIM.ECHO_HZ, 'the first is heard before the next snapshot');
    // Inside the gap they wait, and add their weight to the next.
    mixer.update(frame({ tick: 24, events: shots(2) }), OWN_GUNS_GAP_S * 0.4);
    mixer.update(frame({ tick: 36, events: shots(1) }), OWN_GUNS_GAP_S * 0.8);
    assert.equal(guns.length, 1, 'a drum roll on the bus the exposure strike rides');
    mixer.update(frame({ tick: 48 }), OWN_GUNS_GAP_S * 2);
    assert.equal(guns[1]!.guns, 3, 'three shots went unheard');
    assert.equal(mixer.rungAt(OWN_GUNS_GAP_S * 2), null, 'and none of it ducks the water');
  });

  it('keeps no beat, though there is a shot on every snapshot', () => {
    // Sounded on the tick, a fight was a pulse at 0.6 s to the millisecond for as
    // long as it lasted, and an exact beat is the Consortium's (§8).
    const { sink, guns } = recorder();
    const mixer = new SelfMixer(sink);
    for (let i = 0; i < 20 * SIM.ECHO_HZ; i++) {
      const events = [event(SelfEventKind.Fired, 3, 0.4)];
      mixer.update(frame({ tick: 12 * (i + 1), events }), i / SIM.ECHO_HZ);
    }
    const gaps = guns.slice(1).map((shot, i) => shot.at - guns[i]!.at);
    assert.ok(Math.min(...gaps) >= OWN_GUNS_GAP_S - 1e-9, `two came ${Math.min(...gaps)} s apart`);
    const alike = gaps.slice(1).filter((gap, i) => Math.abs(gap - gaps[i]!) < 0.01).length;
    assert.ok(alike < gaps.length / 5, `${alike} of ${gaps.length} gaps are the one before again`);
  });

  it('gives a picket’s routine ping its own small sound, and the commander theirs', () => {
    const { sink, calls } = recorder();
    const mixer = new SelfMixer(sink);
    mixer.update(frame({ tick: 12, events: [routine(5)] }), 0);
    assert.deepEqual(
      calls.filter((call) => call !== 'bed'),
      ['routinePing'],
      'a door slammed that nobody slammed'
    );
    assert.equal(mixer.rungAt(0), null);
    mixer.update(frame({ tick: 24, events: [event(SelfEventKind.Ping, 6)] }), 1);
    assert.ok(calls.includes('transmit'));
  });

  it('opens the water for a hull that goes silent, though the rest are still loud', () => {
    // §4 promises the moment to "the first time a player toggles it", and the
    // whole force silent at once is a thing no counted skirmish ever did.
    const { sink, worldGains } = recorder();
    const mixer = new SelfMixer(sink);
    const heard = (over: Partial<SelfAudioFrame>, now: number): number => {
      mixer.update(frame(over), now);
      mixer.applyChain(null, now);
      return worldGains.at(-1)!;
    };
    const before = heard({ tick: 12, fleetSig: 30 }, 0);
    const swell = heard({ tick: 24, fleetSig: 30, quieted: true }, 0.2);
    assert.ok(20 * Math.log10(swell / before) >= 5.9, `${swell / before} is not +6 dB`);
    assert.ok(swell <= SILENT_MIX.WORLD_GAIN);
    assert.equal(heard({ tick: 36, fleetSig: 30 }, 2), swell, 'and holds long enough to hear');
    assert.equal(heard({ tick: 48, fleetSig: 30 }, 4), before, 'then agrees with the HUD again');
  });

  it('opens it though a contact has just arrived, and not though the player is being lit', () => {
    // "Whatever the rest are doing". A contact claims the water for nearly half of a
    // match, so as often as not the swell was the bus coming back to where it was.
    const { sink, worldGains } = recorder();
    const mixer = new SelfMixer(sink);
    const under = (rung: 'contact' | null, now: number): number => {
      mixer.applyChain(rung, now);
      return worldGains.at(-1)!;
    };
    mixer.update(frame({ tick: 12, fleetSig: 30, quieted: true }), 0);
    const open = under(null, 0);
    assert.equal(under('contact', 0.2), open, 'an arrival shut the water a hull had just opened');
    mixer.update(frame({ tick: 60, fleetSig: 30 }), 4);
    assert.ok(under('contact', 4) < 1, 'and after it, a contact is a contact again');
    mixer.update(
      frame({
        tick: 120,
        fleetSig: 30,
        quieted: true,
        events: [event(SelfEventKind.Exposed, 1, 0)],
      }),
      9
    );
    assert.ok(under(null, 9) < open, 'nothing holds the water open over an exposure');
  });

  it('does not shut it, when the swell is over, for what arrived under it', () => {
    // Put off until the three seconds are up, the arrival's claim shuts the sea then: for
    // a contact the water was open over, and two seconds after it was heard.
    const { sink, worldGains } = recorder();
    const mixer = new SelfMixer(sink);
    const silent = { fleetSig: 4, silentRunning: true };
    const chain = (now: number, arrivedAt: number): number => {
      mixer.applyChain('contact', now, arrivedAt);
      return worldGains.at(-1)!;
    };
    mixer.update(frame({ tick: 12, ...silent, quieted: true }), 0);
    const open = chain(1, 1);
    mixer.update(frame({ tick: 204, ...silent }), 3.2);
    assert.equal(chain(3.2, 1), open);
    assert.ok(chain(3.4, 3.4) < open, 'one that comes after it is an arrival like any other');
  });

  it('lets go of the fleet and of its swell when nobody describes it any more', () => {
    const { sink } = recorder();
    const mixer = new SelfMixer(sink);
    mixer.update(frame({ tick: 12, fleetSig: 80, quieted: true }), 0);
    assert.ok(mixer.isOpen(1) && mixer.heardSig === 80, 'the premise');
    mixer.letGo();
    assert.equal(mixer.isOpen(1), false);
    assert.equal(mixer.heardSig, 0);
  });

  it('opens it as fast over an arrival as over nothing', () => {
    // Lifting the arrival's claim is a rise like any other, and the slow ramp for
    // those was still 1.6 dB short when the three seconds were up.
    const swell = (rung: 'contact' | null): { gain: number; rampS: number } => {
      const { sink, worldGains, worldRamps } = recorder();
      const mixer = new SelfMixer(sink);
      mixer.update(frame({ tick: 12, fleetSig: 30 }), 0);
      mixer.applyChain(rung, 0);
      mixer.update(frame({ tick: 24, fleetSig: 30, quieted: true }), 0.2);
      mixer.applyChain(rung, 0.2);
      return { gain: worldGains.at(-1)!, rampS: worldRamps.at(-1)! };
    };
    assert.deepEqual(swell('contact'), swell(null));
  });

  it('opens it once for an order given with a shot still ringing', () => {
    // A hull told to be silent is quiet a second later, and the one stopped beside it
    // rings on for another. The swell ran out before the wait did, so the sea opened,
    // shut and opened again with the label reading the same throughout.
    const orderedS = 1;
    for (const ringsS of [orderedS, 1.8]) {
      const labels: string[] = [];
      const { sink, worldGains } = recorder();
      const mixer = new SelfMixer({ ...sink, bed: (mix) => labels.push(mix.label) });
      for (let tick = 0; tick < 12 * SIM.ECHO_HZ; tick++) {
        const now = tick / SIM.ECHO_HZ;
        const over = { fleetSig: now < ringsS ? 70 : 4, quieted: now === orderedS };
        mixer.update(frame({ tick: tick * 12, silentRunning: true, ...over }), now);
        mixer.applyChain(null, now);
      }
      const open = worldGains.map((gain) => gain > 1);
      const from = ringsS * SIM.ECHO_HZ;
      assert.equal(open.indexOf(true), from, `the force is quiet at ${ringsS} s`);
      assert.ok(!open.slice(from).includes(false), 'the sea opened, and shut again');
      assert.equal(labels[from], 'silent running', 'and the plant goes with it');
    }
  });

  it('is silent only while it is quiet, whatever posture it is in', () => {
    // docs/systems-echo.md §6: a cut drive "cannot quieten a hull that is loud for
    // another reason". A stopped flight round a singing Cantus reads SIG 80 on the
    // meter, and the mix played the quietest plant there is and opened the sea.
    assert.equal(isQuiet(true, 8), true);
    assert.equal(isQuiet(true, 72), false);
    assert.equal(isQuiet(false, 8), false);
    const labels: string[] = [];
    const { sink, worldGains } = recorder();
    const mixer = new SelfMixer({ ...sink, bed: (mix) => labels.push(mix.label) });
    const at = (tick: number, fleetSig: number, silentRunning = true): string => {
      mixer.update(frame({ tick: tick * 12, fleetSig, silentRunning }), tick / SIM.ECHO_HZ);
      mixer.applyChain(null, tick / SIM.ECHO_HZ);
      return labels.at(-1)!;
    };
    assert.equal(at(1, 80), 'full plant');
    assert.ok(worldGains.at(-1)! < 1, 'and the player is as deaf as the meter says');
    assert.equal(mixer.heardSilent, false, 'the score is told the same');
    // The order that quietens a loud fleet is heard at once.
    assert.equal(at(100, 60, false), 'machinery');
    assert.equal(at(101, 8), 'silent running');
    assert.equal(mixer.heardSilent, true);
  });

  it('does not swap the plant for the sea with every shot of a stopped fleet', () => {
    // Weapons work with the drive cut, and each shot is loud for two seconds. Held to
    // every gun in the roster: with a wait three seconds long the sea opened and shut
    // on every shot of a Bulwark's.
    const loudS = SILENT_RUNNING.BREAK_SILENCE_DURATION_S;
    const reloads = new Set(Object.values(UNIT_STATS).map((unit) => unit.attackCooldownS));
    for (const reloadS of [...reloads].filter((reload) => reload > loudS)) {
      const labels: string[] = [];
      const { sink } = recorder();
      const mixer = new SelfMixer({ ...sink, bed: (mix) => labels.push(mix.label) });
      for (let tick = 0; tick < 60 * SIM.ECHO_HZ; tick++) {
        const now = tick / SIM.ECHO_HZ;
        const fleetSig = now % reloadS < loudS ? 34 : 4;
        mixer.update(frame({ tick: tick * 12, fleetSig, silentRunning: true }), now);
      }
      assert.ok(
        !labels.includes('silent running'),
        `the sea opened between shots ${reloadS} s apart`
      );
    }
  });

  it('keeps an engagement that opened behind a hidden tab one engagement', () => {
    const { sink, calls } = recorder();
    const mixer = new SelfMixer(sink);
    mixer.miss(frame({ tick: 60, events: [event(SelfEventKind.Damaged, 7)] }));
    mixer.update(frame({ tick: 120, events: [event(SelfEventKind.Damaged, 7)] }), 0);
    assert.ok(!calls.includes('underFire'), 'the log wrote its row while the tab was away');
  });
});

describe('under fire and the idle notice', () => {
  it('plays one blow per engagement, not one per round', () => {
    // docs/ui-ux.md §5: the log records the first blow of an engagement
    // rather than every round of it, and the cue follows the same window.
    const { sink, calls } = recorder();
    const mixer = new SelfMixer(sink);

    mixer.update(frame({ tick: 60, events: [event(SelfEventKind.Damaged, 7)] }), 0);
    mixer.update(frame({ tick: 120, events: [event(SelfEventKind.Damaged, 7)] }), 1);
    mixer.update(frame({ tick: 300, events: [event(SelfEventKind.Damaged, 7)] }), 5);
    assert.equal(calls.filter((c) => c === 'underFire').length, 1, 'one fight, one blow heard');

    // Ten *quiet* seconds re-arm it, counted from the last blow rather than
    // the first: a battle that keeps landing rounds is one engagement however
    // long it runs, and the cue only speaks again once it has actually let up.
    const rearm = 300 + PERSISTENCE.UNDER_FIRE_REARM_S * SIM.TICK_HZ;
    mixer.update(frame({ tick: rearm, events: [event(SelfEventKind.Damaged, 7)] }), 16);
    assert.equal(calls.filter((c) => c === 'underFire').length, 2);
  });

  it('measures the engagement in ticks, so a hidden tab cannot desync it', () => {
    // The renderer applies the same window to its log rows off the same tick.
    // Were this the audio clock, it would freeze while the tab is hidden and
    // the ear would disagree with the record by however long the player
    // looked away.
    const { sink, calls } = recorder();
    const mixer = new SelfMixer(sink);

    mixer.update(frame({ tick: 60, events: [event(SelfEventKind.Damaged, 7)] }), 0);
    // A minute of ticks arrives while the audio clock has barely moved.
    mixer.update(
      frame({ tick: 60 + 60 * SIM.TICK_HZ, events: [event(SelfEventKind.Damaged, 7)] }),
      0.05
    );
    assert.equal(calls.filter((c) => c === 'underFire').length, 2, 'the ticks decide, not the mix');
  });

  it('keeps engagements per hull, not per force', () => {
    // Two hulls hit in the same window are two fights: the player must hear
    // that the second one started.
    const { sink, calls } = recorder();
    const mixer = new SelfMixer(sink);

    mixer.update(frame({ tick: 60, events: [event(SelfEventKind.Damaged, 7)] }), 0);
    mixer.update(frame({ tick: 120, events: [event(SelfEventKind.Damaged, 8)] }), 1);
    assert.equal(calls.filter((c) => c === 'underFire').length, 2);
  });

  it('counts only the blows that sounded', () => {
    // The harness reads firedCounts to ask "did it sound" — a Damaged event
    // folded into a running engagement was delivered, not played.
    const { sink } = recorder();
    const mixer = new SelfMixer(sink);
    mixer.update(frame({ tick: 60, events: [event(SelfEventKind.Damaged, 7)] }), 0);
    mixer.update(frame({ tick: 120, events: [event(SelfEventKind.Damaged, 7)] }), 1);
    assert.equal(mixer.firedCounts['Damaged'], 1);
  });

  it('speaks the idle notice without ducking the water', () => {
    // A chore may not claim a precedence rung: the ui bus sits outside the
    // chain, and the water sounds exactly as it did before the notice.
    const { sink, calls, worldGains } = recorder();
    const mixer = new SelfMixer(sink);

    mixer.update(frame(), 0);
    const before = worldGains[worldGains.length - 1]!;
    mixer.update(frame({ tick: 60, events: [event(SelfEventKind.HarvesterIdle, 9)] }), 1);
    const after = worldGains[worldGains.length - 1]!;

    assert.equal(calls.filter((c) => c === 'notice').length, 1);
    assert.equal(after, before, 'the notice claims no rung');
    assert.equal(mixer.rungAt(1), null);
  });
});

/**
 * The Lid — docs/audio-direction.md §4, "The Lid" (#285).
 *
 * The decision the doc records is a *split*: souring is state, the bite is
 * news, bleeding is state again. Everything below asserts one half of that
 * split, because a refactor that collapses the three into one sound would
 * still pass every test above.
 */
describe('sour exposure', () => {
  it('says nothing at all in clean water', () => {
    const mix = sourMixFor(0);
    assert.equal(mix.gain, 0);
    assert.equal(mix.rateHz, 0);
    assert.equal(mix.bleeding, false);
  });

  it('tightens as the grace is spent', () => {
    // The rise *is* the countdown: a hull twelve seconds into its twenty is
    // audibly worse off than one three seconds in.
    let previous = 0;
    for (const seconds of [1, 5, 12, 19]) {
      const gain = sourMixFor(seconds).gain;
      assert.ok(gain > previous, `${seconds}s should be louder than the step below`);
      assert.ok(!sourMixFor(seconds).bleeding, `${seconds}s is still inside the grace`);
      previous = gain;
    }
  });

  it('does not pulse while the grace is still running', () => {
    // A pulse is the bleed being paid. Paying nothing sounds like nothing.
    for (const seconds of [1, 10, 19.9]) assert.equal(sourMixFor(seconds).rateHz, 0);
  });

  it('changes state, not merely level, once the grace is gone', () => {
    const nearly = sourMixFor(LID.GRACE_S - 0.1);
    const bleeding = sourMixFor(LID.GRACE_S);
    assert.equal(bleeding.bleeding, true);
    assert.ok(bleeding.gain > nearly.gain, 'the bleed is louder than the last of the grace');
    assert.equal(bleeding.rateHz, SOUR_MIX.BLEED_RATE_HZ, 'and it acquires a pulse');
    assert.equal(nearly.rateHz, 0);
  });

  it('reads bleeding off the same threshold the HUD does', () => {
    // The HUD prints SOUR — BLEEDING at `sourS >= LID.GRACE_S`. The ear and
    // the words may not disagree about which state a hull is in.
    assert.equal(sourMixFor(LID.GRACE_S - 0.001).bleeding, false);
    assert.equal(sourMixFor(LID.GRACE_S).bleeding, true);
    assert.equal(sourMixFor(LID.GRACE_S + 5).bleeding, true);
  });

  it('stays clear of the low band the plant bed occupies', () => {
    // §4 reserves the low band for a crush cue that does not exist yet, and
    // the two are opposite instructions — they may not share material.
    const loudest = SELF_BANDS[SELF_BANDS.length - 1]!;
    assert.ok(SOUR_MIX.CENTRE_HZ > loudest.cutoffHz);
  });

  it('stays a bed rather than a competitor for the mix', () => {
    // §12 keeps the loudest event in the game for being lit, and this is a
    // texture that runs for as long as a hull is up there — it may not sit at
    // the level of the plant bed it plays over.
    assert.ok(SOUR_MIX.BLEED_GAIN > SOUR_MIX.GRACE_GAIN, 'bleeding is worse than souring');
    assert.ok(
      SOUR_MIX.BLEED_GAIN < SELF_BANDS[SELF_BANDS.length - 1]!.selfGain,
      'and still sits under the plant bed at full noise'
    );
  });
});

describe('the sour bite', () => {
  it('sounds once for a whole fleet crossing together', () => {
    // Six hulls ordered shallow cross on one tick. That is one piece of news
    // at six times the amplitude, not six pieces of news.
    const { sink, calls } = recorder();
    const mixer = new SelfMixer(sink);
    const crossing = [1, 2, 3, 4, 5, 6].map((id) => event(SelfEventKind.SourBleed, id));

    mixer.update(frame({ tick: 7, events: crossing }), 0);

    assert.equal(calls.filter((c) => c === 'sourBite').length, 1);
  });

  it('sounds again for a hull that spent its grace twice', () => {
    // Dived, recovered, climbed back. Two crossings, two pieces of news.
    const { sink, calls } = recorder();
    const mixer = new SelfMixer(sink);

    mixer.update(frame({ tick: 7, events: [event(SelfEventKind.SourBleed)] }), 0);
    mixer.update(frame({ tick: 900, events: [event(SelfEventKind.SourBleed)] }), 180);

    assert.equal(calls.filter((c) => c === 'sourBite').length, 2);
  });

  it('ducks below the exposure strike rather than over it', () => {
    // Being lit outranks the water souring, and the door does not stop
    // slamming because the Lid bit.
    const { sink } = recorder();
    const mixer = new SelfMixer(sink);

    mixer.update(frame({ tick: 1, events: [event(SelfEventKind.Exposed, 1, 0)] }), 0);
    mixer.update(frame({ tick: 2, events: [event(SelfEventKind.SourBleed, 2)] }), 0.2);

    assert.equal(mixer.rungAt(0.2), 'self-exposure');
  });

  it('leaves the contact bus alone while merely souring', () => {
    // The texture claims no rung. A player in the Lid is bleeding, not deaf —
    // §4 already owns "being loud makes you deaf", and sour is not loudness.
    const { sink, worldGains } = recorder();
    const mixer = new SelfMixer(sink);

    mixer.update(frame({ tick: 1, fleetSig: 10, sourS: 0 }), 0);
    const clean = worldGains[worldGains.length - 1]!;
    mixer.update(frame({ tick: 2, fleetSig: 10, sourS: 19 }), 1);
    const souring = worldGains[worldGains.length - 1]!;

    assert.equal(souring, clean);
    assert.equal(mixer.rungAt(1), null);
  });

  it('drives the texture from the frame every tick', () => {
    const { sink, sourMixes } = recorder();
    const mixer = new SelfMixer(sink);

    mixer.update(frame({ tick: 1, sourS: 0 }), 0);
    mixer.update(frame({ tick: 2, sourS: 10 }), 1);
    mixer.update(frame({ tick: 3, sourS: LID.GRACE_S }), 2);

    assert.equal(sourMixes.length, 3);
    assert.equal(sourMixes[0]!.gain, 0);
    assert.ok(sourMixes[1]!.gain > 0 && !sourMixes[1]!.bleeding);
    assert.equal(sourMixes[2]!.bleeding, true);
  });
});

describe('the exposure strike, with one bearing per ping (#1290)', () => {
  /** A recorder that keeps the pan each exposure strike was voiced at. */
  function panRecorder() {
    const { sink } = recorder();
    const pans: number[] = [];
    sink.exposure = (_now, pan) => pans.push(pan);
    return { sink, pans };
  }

  it('strikes once, panned, when one of the lit hulls carries the bearing', () => {
    // A ping lights three hulls of a group on one pass, and only the nearest
    // is sent the bearing, wherever it falls in the list. Centred copies
    // beside the panned strike would pull its image to the middle, which is
    // the precision the owner kept.
    const { sink, pans } = panRecorder();
    const mixer = new SelfMixer(sink);
    const lit = [
      event(SelfEventKind.Exposed, 2),
      event(SelfEventKind.Exposed, 3),
      event(SelfEventKind.Exposed, 1, Math.PI),
    ];
    mixer.update(frame({ tick: 4, events: lit }), 0);
    assert.deepEqual(pans, [-1]);
  });

  it('strikes once for each ping on the tick, though both lit the same hull', () => {
    // Two pingers transmit on one tick. The first gives hull 1 its bearing and
    // leaves hull 2 bare; the second gives hull 2 a bearing of its own. Each
    // ping keeps its strike, and the bare event takes neither, redelivered or
    // not.
    const { sink, pans } = panRecorder();
    const mixer = new SelfMixer(sink);
    const lit = [
      event(SelfEventKind.Exposed, 1, Math.PI),
      event(SelfEventKind.Exposed, 2),
      event(SelfEventKind.Exposed, 2, 0),
    ];
    mixer.update(frame({ tick: 6, events: lit }), 0);
    mixer.update(frame({ tick: 6, events: lit }), 0.05);
    assert.deepEqual(pans, [-1, 1]);
  });

  it('strikes softer for a contact that has just done it, and in full for any other', () => {
    // A picket's set lights a base every twenty seconds for as long as a siege lasts,
    // and the loudest thing in the game went off on a clock. Known by its bearing, which
    // is another hull's from one ping to the next, it would be struck in full half the
    // time, and a second enemy beside it as though it were the first.
    const { sink } = recorder();
    const levels: number[] = [];
    sink.exposure = (_now, _pan, level) => levels.push(level);
    const mixer = new SelfMixer(sink);
    const lit = (second: number, bearing: number, contactId?: number): number => {
      const events = [{ ...event(SelfEventKind.Exposed, 1, bearing), contactId }];
      mixer.update(frame({ tick: second * SIM.TICK_HZ, events }), second);
      return levels.at(-1)!;
    };
    assert.equal(lit(10, 3.1, 7), 1);
    assert.equal(lit(30, 0.4, 7), 0.5, 'the same one, told to a hull on its other side');
    assert.equal(lit(35, 0.4, 8), 1, 'another, from where that came from');
    for (const second of [50, 70, 90, 110]) {
      assert.equal(lit(second, 0.4, 7), 0.5, `still at it at ${second} s`);
    }
    assert.equal(lit(160, 0.4, 7), 1, 'and after a while without, it is news');
    assert.equal(lit(170, 0.4), 1);
    assert.equal(lit(180, 0.4), 1, 'whoever the chart cannot place is not the last one again');
    // A rematch hands the same handles out again, on a clock that starts from nothing.
    mixer.reset();
    assert.equal(lit(30, 0.4, 7), 1, 'the match before is not this one');
  });

  it('strikes once, unpanned, on a tick that carries no bearing', () => {
    // The server sends no such tick since #1300, so this is the fallback: the
    // hulls are still told, once, at no position.
    const { sink, pans } = panRecorder();
    const mixer = new SelfMixer(sink);
    const late = [event(SelfEventKind.Exposed, 2), event(SelfEventKind.Exposed, 3)];
    mixer.update(frame({ tick: 9, events: late }), 0);
    assert.deepEqual(pans, [0]);
  });
});

describe('the strike on the screen’s axis (#1324)', () => {
  it('pans the strike where its bearing is drawn, which turns with the camera', () => {
    // A strike from due east: on the right facing the map's top, on the left
    // turned round, where the flash on that bearing is drawn.
    const { sink } = recorder();
    const pans: number[] = [];
    sink.exposure = (_at, pan) => pans.push(pan);
    const mixer = new SelfMixer(sink);
    mixer.update(frame({ tick: 4, events: [event(SelfEventKind.Exposed, 1, 0)] }), 0);
    mixer.update(
      frame({ tick: 5, yawRad: Math.PI, events: [event(SelfEventKind.Exposed, 2, 0)] }),
      1
    );
    assert.equal(pans.length, 2);
    assert.ok(Math.abs(pans[0]! - 1) < 1e-9, 'facing the top of the map, east is right');
    assert.ok(Math.abs(pans[1]! + 1) < 1e-9, 'turned round, east is left');
  });
});

describe('an eruption (#2234)', () => {
  const vent = (over: Partial<StirInput> = {}): StirInput => ({
    phase: HazardPhase.Warning,
    progress: 0.4,
    pan: -0.6,
    news: false,
    ...over,
  });

  it('is state while the hull is over it, and holds nothing down but for the first of it', () => {
    // The water a vent stands in is the loudest there is and is on the world bus, so the
    // first of it has to be let through. Held for the whole warning, that would be
    // twenty-five seconds of deafness.
    const { sink, stirs } = recorder();
    const mixer = new SelfMixer(sink);
    mixer.update(frame({ tick: 12, vent: vent({ progress: 0, news: true }) }), 0);
    assert.equal(mixer.rungAt(0.2), 'self');
    mixer.update(frame({ tick: 24, vent: vent() }), 1);
    assert.equal(mixer.rungAt(1), null, 'a bed claimed the chain');
    mixer.update(frame({ tick: 36 }), 1.2);
    assert.deepEqual(
      stirs.map(({ news, pan }) => [news, pan]),
      [
        [true, -0.6],
        [false, -0.6],
        [false, 0],
      ]
    );
    assert.ok(stirs[1]!.gain > stirs[0]!.gain && stirs[0]!.gain > 0);
    assert.equal(stirs[2]!.gain, 0, 'the hull is clear, and the sound went on');
    assert.equal(mixer.firedCounts.VentStirring, 1);
  });

  it('goes off once a tick, as the one with a hull over it', () => {
    const { sink, bursts, burstLevels } = recorder();
    const mixer = new SelfMixer(sink);
    const weather: BurstHeard = { pan: 0.2, near: 0.9, caught: false };
    const under: BurstHeard = { pan: -0.5, near: 0.1, caught: true };
    mixer.update(frame({ tick: 12, bursts: [weather, under] }), 0);
    assert.deepEqual(bursts, [under]);
    assert.deepEqual(burstLevels, [1], 'whole, however far off the player is looking');
    assert.equal(mixer.rungAt(0.5), 'self');
  });

  it('is never as loud with nobody over it, though Silent Running opens the water', () => {
    // Six decibels is what weather is down by, and what the posture opens the bus by (§4).
    const { sink, worldGains, burstLevels } = recorder();
    const mixer = new SelfMixer(sink);
    const beside: BurstHeard = { pan: 0, near: 1, caught: false };
    mixer.update(frame({ tick: 0, fleetSig: 4 }), 0);
    mixer.applyChain(null, 0);
    // From the very tick the water opens on.
    for (let i = 1; i <= 2; i++) {
      const silent = { fleetSig: 4, silentRunning: true };
      mixer.update(frame({ tick: 12 * i, ...silent, bursts: [beside] }), i * 5);
      mixer.applyChain(null, i * 5);
      const water = worldGains.at(-1)!;
      assert.ok(water > 1.9, `the water stands at ${water}, which is not open`);
      const heard = burstLevels.at(-1)! * water;
      assert.ok(heard <= 0.5 + 1e-9, `${heard} of a hull's own, on tick ${i} of it`);
    }
    // Nor is it raised for a fleet whose own noise has shut the water.
    for (let i = 3; i <= 5; i++) mixer.update(frame({ tick: 12 * i, fleetSig: 90 }), i * 5);
    mixer.update(frame({ tick: 72, fleetSig: 90, bursts: [beside] }), 30);
    mixer.applyChain(null, 30);
    assert.ok(worldGains.at(-1)! < 0.5, 'the premise: a loud fleet hears less of the water');
    assert.equal(burstLevels.at(-1), 0.5);
  });

  it('is weather with nobody over it: the nearer of two, and it holds nothing down', () => {
    const { sink, bursts } = recorder();
    const mixer = new SelfMixer(sink);
    const [near, far] = [0.8, 0.2].map((each): BurstHeard => ({
      pan: 0,
      near: each,
      caught: false,
    }));
    mixer.update(frame({ tick: 12, bursts: [far!, near!] }), 0);
    assert.deepEqual(bursts, [near]);
    assert.equal(mixer.rungAt(0.1), null);
  });
});

describe('a storm on a hull (#2262)', () => {
  it('holds the water down for each breath of it, and not for the half minute it stands', () => {
    const { sink, storms, stirs } = recorder();
    const mixer = new SelfMixer(sink);
    const storm = (phase: HazardPhase, progress: number, news: boolean): StirInput => ({
      phase,
      progress,
      pan: 0.5,
      news,
    });
    mixer.update(frame({ tick: 12, storm: storm(HazardPhase.Warning, 0, true) }), 0);
    assert.equal(mixer.rungAt(0.2), 'self');
    mixer.update(frame({ tick: 24, storm: storm(HazardPhase.Warning, 0.4, false) }), 5);
    assert.equal(mixer.rungAt(5), null, 'a bed claimed the chain');
    mixer.update(frame({ tick: 36, storm: storm(HazardPhase.Active, 0, true) }), 12);
    assert.equal(mixer.rungAt(12.2), 'self', 'it set in, and nothing stood back for it');
    mixer.update(frame({ tick: 48, storm: storm(HazardPhase.Active, 0.5, false) }), 27);
    assert.equal(mixer.rungAt(27), null);
    mixer.update(frame({ tick: 60 }), 28);
    assert.deepEqual(
      storms.map(({ news, pan }) => [news, pan]),
      [
        [true, 0.5],
        [false, 0.5],
        [true, 0.5],
        [false, 0.5],
        [false, 0],
      ]
    );
    assert.equal(storms.at(-1)!.gain, 0, 'the hull is clear, and the sound went on');
    assert.equal(mixer.firedCounts.Storm, 2);
    assert.ok(
      stirs.every(({ gain }) => gain === 0),
      'and it was heard as a vent'
    );
  });
});

describe("the Sounder's answering call (§5, #2231)", () => {
  it('sounds once while it sounds, holds only the score, and is let go with the rest', () => {
    const { sink, calls } = recorder();
    const mixer = new SelfMixer(sink);
    const heard = (): number => calls.filter((call) => call === 'sounderCall').length;
    mixer.update(frame({ tick: 12, sounderCall: true }), 0);
    // The same snapshot again, and a second creature on the heels of the first.
    mixer.update(frame({ tick: 12, sounderCall: true }), 0);
    mixer.update(frame({ tick: 24, sounderCall: true }), 0.2);
    assert.equal(heard(), 1);
    assert.equal(mixer.rungAt(SOUNDER_CALL_S - 0.1), 'world', '§13: the last row is its own');
    assert.equal(mixer.rungAt(SOUNDER_CALL_S + 0.1), null);
    mixer.update(frame({ tick: 600, sounderCall: true }), 10);
    assert.equal(heard(), 2, 'and the next is another');
    assert.equal(mixer.firedCounts.SounderCall, 2);
    mixer.letGo();
    assert.equal(mixer.rungAt(10.1), null);
  });

  it('gives way on the chain to everything the player is told by another bus', () => {
    const { sink } = recorder();
    const mixer = new SelfMixer(sink);
    const blow = [{ kind: SelfEventKind.Damaged, unitId: 1 }];
    mixer.update(frame({ tick: 12, sounderCall: true, events: blow }), 0);
    assert.equal(mixer.rungAt(0.1), 'self');
    assert.equal(mixer.rungAt(1), 'world', 'and takes the rung back once the blow has rung');
  });
});

describe('a picture that stops, and a tab that is hidden (§12, "Tab blur")', () => {
  it('leaves nothing waiting to be heard when it comes back', () => {
    // A shot and a bang wait out the one before them, and a toll goes on. Every one-shot a frame can ask for
    // is in here, so whatever is made to wait next is held to it too (#2523).
    const kinds = Object.values(SelfEventKind).filter((kind) => typeof kind === 'number');
    const everything = (i: number): SelfAudioFrame =>
      frame({
        tick: 12 * i,
        events: [
          routine(i),
          ...kinds.map((kind) => event(kind, i, 0.4)),
          { ...event(SelfEventKind.ToneEnded, i), tone: { heldS: 20, ofS: 20, answered: true } },
        ],
        returns: [{ rangeM: 500, pan: 0 }],
        sounderCall: true,
        quieted: true,
        vent: { phase: HazardPhase.Warning, progress: 0, pan: 0, news: true },
        storm: { phase: HazardPhase.Warning, progress: 0, pan: 0, news: true },
        bursts: [{ pan: 0, near: 1, caught: true }],
        bangs: [{ pan: 0, near: 1 }],
        bells: { call: BellCall.Altered, bells: [0, 1, 0].map((near) => ({ pan: 0, near })) },
      });
    /** What is heard in the ten seconds after two such snapshots and `stop`. */
    const heardAfter = (stop: (mixer: SelfMixer) => void): string[] => {
      const { sink, calls, guns, bangs, bells, bursts, returns, stirs, storms, replies } =
        recorder();
      const mixer = new SelfMixer(sink);
      for (let i = 1; i <= 2; i++) mixer.update(everything(i), i / SIM.ECHO_HZ);
      stop(mixer);
      for (const each of [calls, guns, bangs, bells, bursts, returns, stirs, storms, replies]) {
        each.length = 0;
      }
      // The clock stood still meanwhile, so it goes on from where it was.
      for (let i = 3; i < 50; i++) mixer.update(frame({ tick: 9000 + 12 * i }), i / SIM.ECHO_HZ);
      return [
        ...calls.filter((call) => call !== 'bed'),
        ...guns.map(() => 'a shot'),
        ...bangs.map(() => 'a bang'),
        ...bells.map(() => 'a bell'),
        ...replies.map(() => 'a reply'),
        ...[...bursts, ...returns].map(() => 'something else'),
        ...[...stirs, ...storms].filter(({ news }) => news).map(() => 'a breath'),
      ];
    };
    assert.deepEqual(
      heardAfter(() => {}),
      ['a shot', 'a bang', 'a bell', 'a bell', 'a reply'],
      'the premise: these are what waits'
    );
    assert.deepEqual(
      heardAfter((mixer) => mixer.letGo()),
      [],
      'the signal dropped'
    );
    assert.deepEqual(
      heardAfter((mixer) => mixer.reset()),
      [],
      'another match began'
    );
    assert.deepEqual(
      heardAfter((mixer) => {
        for (let i = 3; i < 600; i++) mixer.miss(frame({ tick: 12 * i }));
      }),
      [],
      'the tab was hidden'
    );
  });
});

describe('the player’s own mines and charges going off (§4, #2512)', () => {
  const STEP_S = 1 / SIM.ECHO_HZ;
  /** The most mines a navy may hold armed: the Commune's (docs/systems-combat.md §6). */
  const MOST_LAID = mineCapFor(Faction.Pelagia);
  const at = (near: number, pan = 0): BangHeard => ({ near, pan });
  /** Snapshot `i` of a match, with these going off on it. */
  const hear = (mixer: SelfMixer, i: number, bangs?: BangHeard[]) =>
    mixer.update(frame({ tick: 12 * i, ...(bangs === undefined ? {} : { bangs }) }), i * STEP_S);

  it('is one bang for all that go off on a tick, and it is the nearest', () => {
    const { sink, bangs } = recorder();
    const mixer = new SelfMixer(sink);
    hear(mixer, 1, [at(0.2, 0.9), at(0.8, -0.3), at(0.5, 0.1)]);
    assert.deepEqual(bangs, [{ at: STEP_S, near: 0.8, pan: -0.3 }]);
    assert.equal(mixer.firedCounts.Bang, 1);
    assert.equal(mixer.rungAt(STEP_S + 0.5), 'self', 'the rest of the mix stood where it was');
  });

  it('is told however far off it is', () => {
    const { sink, bangs } = recorder();
    hear(new SelfMixer(sink), 1, [at(0)]);
    assert.equal(bangs.length, 1);
  });

  it('begins no two inside the gap, and loses none of a string', () => {
    const { sink, bangs } = recorder();
    const mixer = new SelfMixer(sink);
    // A mine a snapshot, and the eighth is the one beside the ear. It goes off inside the
    // seventh's gap, so it has to wait to be heard.
    const nears = [0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 1];
    nears.forEach((near, i) => hear(mixer, i + 1, [at(near)]));
    assert.ok(bangs.at(-1)!.near < 1, 'the premise: the last of them is still waiting');
    // Nothing goes off after it, and it is still owed.
    for (let i = nears.length + 1; i < nears.length + 6; i++) hear(mixer, i);
    for (let i = 1; i < bangs.length; i++) {
      const gapS = bangs[i]!.at - bangs[i - 1]!.at;
      assert.ok(gapS >= BANG_GAP_S - 1e-9, `${gapS} s between two`);
    }
    assert.ok(bangs.length < nears.length && bangs.length > 2, `${bangs.length} for a string`);
    assert.equal(bangs.at(-1)!.near, 1, 'the last of them was never heard');
    const heard = bangs.length;
    for (let i = 20; i < 40; i++) hear(mixer, i);
    assert.equal(bangs.length, heard, 'and it went on after the last');
  });

  it('keeps no beat, though a field goes off a mine a snapshot', () => {
    // Kept to its snapshots, the longest string a navy can lay was 0.4 s exactly, each one's
    // second thud on the next one's first, and a beat is the Consortium's (§8).
    const { sink, bangs } = recorder();
    const mixer = new SelfMixer(sink);
    for (let i = 1; i <= MOST_LAID; i++) hear(mixer, i, [at(1)]);
    assert.equal(bangs[0]!.at, STEP_S, 'the first is with the picture');
    const gaps = bangs.slice(1).map((bang, i) => bang.at - bangs[i]!.at);
    assert.ok(gaps.length > 5, `${gaps.length + 1} for the whole field`);
    assert.ok(Math.min(...gaps) >= BANG_GAP_S - 1e-9, `two came ${Math.min(...gaps)} s apart`);
    const alike = gaps.slice(1).filter((gap, i) => Math.abs(gap - gaps[i]!) < 0.01).length;
    assert.ok(alike < gaps.length / 5, `${alike} of ${gaps.length} gaps are the one before again`);
    // One on its own is never late, once the last is over.
    hear(mixer, 40, [at(1)]);
    assert.ok(Math.abs(bangs.at(-1)!.at - 40 * STEP_S) < 1e-9);
  });

  it('owes the next match nothing', () => {
    const { sink, bangs } = recorder();
    const mixer = new SelfMixer(sink);
    hear(mixer, 1, [at(1)]);
    hear(mixer, 2, [at(1)]);
    mixer.reset();
    hear(mixer, 3);
    assert.equal(bangs.length, 1);
    // And its first is not held back for the last match's.
    hear(mixer, 3, [at(1)]);
    assert.equal(bangs.length, 2);
  });
});

describe('the bells of the player’s own rows (§4, #2464)', () => {
  const STEP_S = 1 / SIM.ECHO_HZ;
  const rang = (call: BellCall, count: number): BellsHeard => ({
    call,
    bells: Array.from({ length: count }, (_, i) => ({ pan: 0, near: i / 10 })),
  });
  const hear = (mixer: SelfMixer, i: number, bells?: BellsHeard) =>
    mixer.update(frame({ tick: 12 * i, ...(bells === undefined ? {} : { bells }) }), i * STEP_S);

  it('strikes the first on the snapshot that tells of it', () => {
    for (const call of [BellCall.Convened, BellCall.Altered, BellCall.Every]) {
      const { sink, bells } = recorder();
      const mixer = new SelfMixer(sink);
      hear(mixer, 1, rang(call, 1));
      assert.deepEqual(bells, [{ at: STEP_S, pan: 0, near: 0 }]);
      assert.equal(mixer.rungAt(STEP_S + 0.5), 'self', 'the rest of the mix stood where it was');
    }
  });

  it('counts five for five rows, in the order they turned, whatever the snapshots do', () => {
    // On the tick, and then with the network gone for a second in the middle of it.
    for (const late of [0, 5]) {
      const { sink, bells } = recorder();
      const mixer = new SelfMixer(sink);
      hear(mixer, 1, rang(BellCall.Altered, 5));
      hear(mixer, 2);
      for (let i = 3 + late; i < 40; i++) hear(mixer, i);
      assert.deepEqual(
        bells.map(({ near }) => near),
        [0, 0.1, 0.2, 0.3, 0.4]
      );
      const gaps = bells.slice(1).map(({ at }, i) => at - bells[i]!.at);
      assert.ok(Math.min(...gaps) >= TOLL_S.GAP - 1e-9, `two ran together: ${gaps}`);
      assert.equal(mixer.firedCounts.Bells, 1);
    }
  });

  it('strikes each where its row is drawn by then, and not where it was when they rang', () => {
    // The player clicks the log's new row and the camera goes there, while it tolls.
    const { sink, bells } = recorder();
    const mixer = new SelfMixer(sink);
    const from = (pan: number) => Array.from({ length: 5 }, (_, i) => ({ pan, near: i / 10 }));
    hear(mixer, 1, { call: BellCall.Altered, bells: from(0.8) });
    const struck = bells.length;
    assert.ok(struck < 5, 'the premise: some of them are waiting');
    for (let i = 2; i < 40; i++) {
      mixer.update(frame({ tick: 12 * i, tolling: from(-0.8) }), i * STEP_S);
    }
    assert.deepEqual(
      bells.map(({ pan, near }) => [pan, near]),
      [0, 1, 2, 3, 4].map((i) => [i < struck ? 0.8 : -0.8, i / 10])
    );
  });

  it('strikes nothing for where the bells are, when none has rung', () => {
    // An engine opened late in a match is told where they hang and never heard them ring.
    const { sink, bells } = recorder();
    const mixer = new SelfMixer(sink);
    for (let i = 1; i < 20; i++) {
      mixer.update(frame({ tick: 12 * i, tolling: [{ pan: 0, near: 1 }] }), i * STEP_S);
    }
    assert.deepEqual(bells, []);
  });

  it('strikes all seven at once when the player rings them, over a toll still going', () => {
    const { sink, bells } = recorder();
    const mixer = new SelfMixer(sink);
    hear(mixer, 1, rang(BellCall.Altered, 5));
    const tolled = bells.length;
    hear(mixer, 2, rang(BellCall.Every, 7));
    assert.equal(bells.length, tolled + 7);
    assert.ok(bells.at(-1)!.at - bells.at(-7)!.at < 0.15);
    for (let i = 3; i < 40; i++) hear(mixer, i);
    assert.equal(bells.length, tolled + 7, 'the toll went on under it');
  });

  it('strikes a snapshot sent again once', () => {
    const { sink, bells } = recorder();
    const mixer = new SelfMixer(sink);
    hear(mixer, 1, rang(BellCall.Every, 7));
    hear(mixer, 1, rang(BellCall.Every, 7));
    assert.equal(bells.length, 7);
  });

  it('tolls no further for a picture that stopped, a tab that was hidden or the next match', () => {
    const stops: Record<string, (mixer: SelfMixer) => void> = {
      'the signal dropped': (mixer) => mixer.letGo(),
      'the tab was hidden': (mixer) => mixer.miss(frame({ tick: 24 })),
      'the match was over': (mixer) => mixer.reset(),
    };
    for (const [why, stop] of Object.entries(stops)) {
      const { sink, bells } = recorder();
      const mixer = new SelfMixer(sink);
      hear(mixer, 1, rang(BellCall.Altered, 5));
      const tolled = bells.length;
      assert.ok(tolled < 5, 'the premise: some of them are waiting');
      stop(mixer);
      for (let i = 3; i < 40; i++) hear(mixer, i);
      assert.equal(bells.length, tolled, `${why}, and it went on tolling`);
    }
  });
});

describe('the hull in hand crossing the layer (§9, #2463)', () => {
  const STEP_S = 1 / SIM.ECHO_HZ;
  const heard = (calls: readonly string[]) => calls.filter((call) => call === 'crossing').length;
  /** Snapshot `i` of a match, on which the hull in hand crossed or did not. */
  const hear = (mixer: SelfMixer, i: number, crossed = true) =>
    mixer.update(frame({ tick: 12 * i, crossed }), i * STEP_S);

  it('sounds on the snapshot it crosses on, and the water stands back for it', () => {
    const { sink, calls } = recorder();
    const mixer = new SelfMixer(sink);
    hear(mixer, 1, false);
    assert.equal(heard(calls), 0);
    assert.equal(mixer.rungAt(STEP_S), null);
    hear(mixer, 2);
    assert.equal(heard(calls), 1);
    assert.equal(mixer.firedCounts.Crossing, 1);
    assert.equal(mixer.rungAt(2 * STEP_S + 0.5), 'self');
    assert.equal(mixer.rungAt(2 * STEP_S + CROSSING_S + 0.1), null, 'and comes back');
  });

  it('is one sound for a group taken up hull by hull as it crosses', () => {
    const { sink, calls } = recorder();
    const mixer = new SelfMixer(sink);
    for (let i = 1; i * STEP_S < CROSSING_S; i++) hear(mixer, i);
    assert.equal(heard(calls), 1);
    // And one that goes through on its own, later, is another.
    hear(mixer, 20);
    assert.equal(heard(calls), 2);
  });

  it('is not held back in one match by the last one’s', () => {
    const { sink, calls } = recorder();
    const mixer = new SelfMixer(sink);
    hear(mixer, 1);
    mixer.reset();
    hear(mixer, 1);
    assert.equal(heard(calls), 2);
  });
});

describe('a held tone in the plant’s place (§4, #2465)', () => {
  const STEP_S = 1 / SIM.ECHO_HZ;
  const ended = (heldS: number, ofS = 20, answered = false): SelfEvent => ({
    ...event(SelfEventKind.ToneEnded),
    tone: { heldS, ofS, ...(answered ? { answered: true } : {}) },
  });
  /** Feeds a mixer one frame a tick, and says what the bed was last given. */
  function play() {
    const heard = recorder();
    const mixer = new SelfMixer(heard.sink);
    let i = 0;
    return {
      ...heard,
      mixer,
      send: (over: Partial<SelfAudioFrame>, ticks = 1): SelfMix => {
        for (let n = 0; n < ticks; n++, i++) {
          mixer.update(frame({ tick: 12 * i, ...over }), i * STEP_S);
          mixer.applyChain(null, i * STEP_S);
        }
        return heard.beds.at(-1)!;
      },
      now: () => (i - 1) * STEP_S,
    };
  }
  const tone = (share: number, sig = 80): ToneHeard => ({ sig, share });

  it('hands the plant to the rest of the fleet, and leaves the water to all of it', () => {
    const { send, worldGains } = play();
    send({ fleetSig: 28 }, 20);
    const under = send({ fleetSig: 80, tone: tone(0.5), plantSig: 12 }, 20);
    assert.equal(under.selfGain, selfMixFor(12, false).selfGain);
    assert.equal(under.layers.creaks, false, 'something is running, so nothing creaks');
    assert.equal(worldGains.at(-1), selfMixFor(80, false).worldGain, 'and it deafens as 80 does');
  });

  it('goes on with the plant it is told of once the tone has stopped', () => {
    // The hull's own SIG is the tone's for a snapshot or two more. `tone.test.ts` holds the
    // chart to leaving it out, and this the mix to going by what the chart says.
    const { send, beds } = play();
    send({ fleetSig: 28 }, 20);
    send({ fleetSig: 80, tone: tone(0.5), plantSig: 22 }, 20);
    send({ fleetSig: 80, plantSig: 22, events: [ended(20)] });
    send({ fleetSig: 80, plantSig: 22 });
    send({ fleetSig: 28 }, 30);
    const loudest = Math.max(...beds.map(({ selfGain }) => selfGain));
    assert.equal(loudest, selfMixFor(28, false).selfGain);
  });

  it('is louder as the hold goes on and as the SIG is higher, and gone when nobody holds', () => {
    const { send, tones } = play();
    for (const held of [tone(0), tone(1), tone(1, 100), tone(1, 45)]) {
      send({ fleetSig: held.sig, tone: held, plantSig: 0 });
    }
    send({});
    const [first, last, second, sowing, none] = tones.map(({ gain }) => gain);
    const db = (a: number, b: number): number => Math.round(20 * Math.log10(a / b) * 100) / 100;
    assert.deepEqual([db(last!, first!), db(second!, last!), db(last!, sowing!)], [4, 3, 5.25]);
    assert.equal(none, 0);
  });

  it('says on the snapshot itself whether it broke or was held', () => {
    const { send, tones } = play();
    send({ tone: tone(0.4), plantSig: 0 });
    send({ events: [ended(8)] });
    send({ tone: tone(1), plantSig: 0 });
    send({ events: [ended(20)] });
    send({ tone: tone(0.4), plantSig: 0 });
    send({}); // The hull went down with it, which is no event of the tone's.
    assert.deepEqual(
      tones.map(({ stop }) => stop),
      [null, 'broken', null, 'held', null, null]
    );
  });

  it('answers a beat behind a finished one, once, and only where it is told to', () => {
    for (const [end, times] of [
      [ended(20, 20, true), 1],
      [ended(20), 0],
      [ended(8), 0],
    ] as const) {
      const { send, replies, now } = play();
      send({ tone: tone(0.4), plantSig: 0 });
      send({ events: [end, end] });
      const at = now();
      send({}, 40);
      assert.equal(replies.length, times);
      if (times === 1) assert.ok(Math.abs(replies[0]! - at - REPLY_LAG_S) < 1e-9);
    }
  });

  it('says which interval it is where the mission does, and answers in the one it was (#2571)', () => {
    const { send, mixer, tones, answers, now } = play();
    send({ tone: { ...tone(0.5), name: { interval: 'sixth', unitId: 1 } }, plantSig: 0 });
    send({ tone: tone(0.5), plantSig: 0 });
    assert.deepEqual(
      tones.map(({ interval }) => interval),
      ['sixth', undefined]
    );
    const end: SelfEvent = {
      ...event(SelfEventKind.ToneEnded),
      tone: { heldS: 20, ofS: 20, answered: true, interval: 'sixth' },
    };
    // Another hull's goes on in its own while the answer is waited for.
    const other: ToneHeard = { ...tone(0.2), name: { interval: 'third', unitId: 2 } };
    send({ events: [end], tone: other });
    send({ tone: other }, 10);
    assert.deepEqual(answers, ['sixth']);
    // And so is the one that decides a mission.
    mixer.letGo(frame({ events: [end] }), now());
    assert.deepEqual(answers, ['sixth', 'sixth']);
  });
});
