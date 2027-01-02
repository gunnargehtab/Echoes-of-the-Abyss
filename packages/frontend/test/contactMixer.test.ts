/**
 * What each tier is told (#102).
 *
 * The mixer is the last place a fidelity leak could be introduced: it sits
 * between the resolved contact picture and a voice that will happily pan
 * anything it is handed. docs/audio-direction.md §2 — "the mix may never sound
 * more certain than the server is" — is therefore a property of *this* module,
 * and these tests are that property written down.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  Biome,
  Faction,
  FaunaSpecies,
  OrdnanceKind,
  PERSISTENCE,
  ResolutionTier,
  SIM,
} from '@echoes/shared';
import {
  ARRIVAL_GAP_S,
  ContactMixer,
  NEWS_S,
  type Coming,
  type ContactAudioEntry,
  type VoiceLike,
} from '../src/audio/contactMixer.ts';
import { THUMP, levelFor, panFor, type VoiceInputs } from '../src/audio/contactVoice.ts';
import { crowdGain } from '../src/audio/engine.ts';
import { VoiceAllocator } from '../src/audio/voiceAllocator.ts';

class FakeVoice implements VoiceLike {
  readonly updates: VoiceInputs[] = [];
  stopped = false;
  readonly load = THUMP.DUTY;
  update(inputs: VoiceInputs): void {
    this.updates.push(inputs);
  }
  stop(): void {
    this.stopped = true;
  }
  get last(): VoiceInputs {
    return this.updates[this.updates.length - 1]!;
  }
}

/** An echo or a lock, as the mixer holds one until it lands. */
class FakeComing implements Coming {
  dropped = false;
  constructor(
    readonly at: number,
    public pan: number,
    readonly level = 1
  ) {}
  aim(pan: number): void {
    this.pan = pan;
  }
  drop(): void {
    this.dropped = true;
  }
}

function harness(capacity?: number) {
  const built: FakeVoice[] = [];
  const locks: FakeComing[] = [];
  const allocator = new VoiceAllocator(capacity);
  const mixer = new ContactMixer(
    allocator,
    () => {
      const voice = new FakeVoice();
      built.push(voice);
      return voice;
    },
    (at, pan, level) => {
      const lock = new FakeComing(at, pan, level);
      locks.push(lock);
      return lock;
    }
  );
  return { mixer, allocator, built, locks };
}

function entry(overrides: Partial<ContactAudioEntry> & { id: number }): ContactAudioEntry {
  return {
    tier: ResolutionTier.Bearing,
    biome: Biome.OpenWater,
    freshness: 1,
    ...overrides,
  };
}

describe('contact mixer', () => {
  it('gives a Tier-1 contact no bearing and no range', () => {
    const { mixer, built } = harness();
    // Exactly what the renderer builds for a Tier-1 resolution: the fields are
    // absent, because the server sent the listener's own position rather than
    // the contact's, and there is genuinely no bearing in that.
    mixer.update({ tick: 0, entries: [entry({ id: 7, tier: ResolutionTier.Contact })] }, 0);

    assert.equal(built.length, 1);
    assert.equal(built[0]!.last.bearing, undefined);
    assert.equal(built[0]!.last.rangeM, undefined);
  });

  it('never lets a faction reach a voice below Tier 3', () => {
    const { mixer, built } = harness();
    // The families are off by default (#731), and this test is about the
    // *tier* gate rather than that one, so it is turned on here: with the
    // setting off both entries would pass trivially and the property under
    // test would be asserted by the wrong mechanism.
    mixer.setTimbre(true);
    // A Tier-2 entry cannot carry a faction — the renderer would not have one
    // to give — but the guarantee that matters is that timbre identity and
    // classification are the same event, so assert on what arrives.
    mixer.update(
      {
        tick: 0,
        entries: [
          entry({ id: 1, tier: ResolutionTier.Bearing, bearing: 0.4, rangeM: 800 }),
          entry({
            id: 2,
            tier: ResolutionTier.Classification,
            bearing: 0.4,
            rangeM: 800,
            faction: Faction.Hadron,
          }),
        ],
      },
      0
    );

    const at = (tier: ResolutionTier) => built.find((voice) => voice.last.tier === tier)!;
    assert.equal(at(ResolutionTier.Bearing).last.faction, undefined);
    assert.equal(at(ResolutionTier.Classification).last.faction, Faction.Hadron);
  });

  it('withholds identity entirely while the timbre families are off', () => {
    const { mixer, built } = harness();
    // The default, and the point of #731's gate: a classified contact still
    // sounds and still reports what its tier earned — it stops saying what it
    // *is*. Withheld rather than ignored, so the voice has no identity to
    // start using by accident and `timbreFor(undefined)` answers it with the
    // thump the tiers below already use.
    assert.equal(mixer.timbreOn, false);
    mixer.update(
      {
        tick: 0,
        entries: [
          entry({
            id: 9,
            tier: ResolutionTier.Track,
            bearing: 0.4,
            rangeM: 800,
            faction: Faction.Bathyarch,
          }),
        ],
      },
      0
    );

    assert.equal(built[0]!.last.faction, undefined);
    assert.equal(built[0]!.last.fauna, undefined);
    assert.equal(built[0]!.last.ordnance, undefined);
    // Everything the tier did earn is untouched: the gate costs identity and
    // nothing else (docs/ui-ux.md §11's parity table).
    assert.equal(built[0]!.last.tier, ResolutionTier.Track);
    assert.equal(built[0]!.last.bearing, 0.4);
    assert.equal(built[0]!.last.rangeM, 800);
    assert.equal(built[0]!.last.freshness, 1);

    // And it is a switch, not a build: turning it on mid-match reaches the
    // next tick's update, which is what makes §8 auditionable on a device.
    mixer.setTimbre(true);
    mixer.update(
      {
        tick: 1,
        entries: [
          entry({
            id: 9,
            tier: ResolutionTier.Track,
            bearing: 0.4,
            rangeM: 800,
            faction: Faction.Bathyarch,
          }),
        ],
      },
      0.2
    );
    assert.equal(built.length, 1);
    assert.equal(built[0]!.last.faction, Faction.Bathyarch);
  });

  it('tells the voice that the layer is in the way, families on or off, and when it is not', () => {
    // §9, "Crossing the layer": where a contact is and not what it is, so #731's setting
    // has no say in it. The renderer says which are across, and nothing here works it out.
    const { mixer, built } = harness();
    const track = { id: 9, tier: ResolutionTier.Track, faction: Faction.Bathyarch };
    let tick = 0;
    for (const on of [false, true]) {
      mixer.setTimbre(on);
      for (const over of [{ across: true as const }, {}]) {
        mixer.update({ tick, entries: [entry({ ...track, ...over })] }, tick / SIM.TICK_HZ);
        assert.equal(built[0]!.last.across, over.across);
        tick += SIM.TICK_HZ / SIM.ECHO_HZ;
      }
    }
    assert.equal(built.length, 1, 'and it is one voice throughout');
  });

  it('passes bearing straight through rather than re-deriving it', () => {
    const { mixer, built } = harness();
    mixer.update({ tick: 0, entries: [entry({ id: 3, bearing: -1.2, rangeM: 1500 })] }, 0);
    assert.equal(built[0]!.last.bearing, -1.2);
    assert.equal(built[0]!.last.rangeM, 1500);
  });

  it('collapses pan in mono without dropping range', () => {
    const { mixer, built } = harness();
    mixer.setSpatialisation('mono');
    mixer.update({ tick: 0, entries: [entry({ id: 4, bearing: 1.1, rangeM: 600 })] }, 0);

    // §11: mono costs the convenience of hearing where something is, never the
    // fact of it — bearing is still in the contact log and on the scope.
    assert.equal(built[0]!.last.bearing, undefined);
    assert.equal(built[0]!.last.rangeM, 600);
  });

  it('keeps one voice across a tier change instead of re-triggering', () => {
    const { mixer, built } = harness();
    mixer.update({ tick: 0, entries: [entry({ id: 5, tier: ResolutionTier.Contact })] }, 0);
    mixer.update({ tick: 1, entries: [entry({ id: 5, tier: ResolutionTier.Track })] }, 0.2);

    // A contact that got *clearer* must not announce itself as newly heard.
    assert.equal(built.length, 1);
    assert.equal(built[0]!.updates.length, 2);
    assert.equal(built[0]!.stopped, false);
    assert.equal(built[0]!.last.tier, ResolutionTier.Track);
  });

  it('stops a voice when its contact leaves the frame', () => {
    const { mixer, allocator, built } = harness();
    mixer.update({ tick: 0, entries: [entry({ id: 6 })] }, 0);
    mixer.update({ tick: 1, entries: [] }, 0.2);

    assert.equal(built[0]!.stopped, true);
    assert.equal(mixer.activeCount, 0);
    // The slot must go back, or the bus leaks capacity over a long match.
    assert.equal(allocator.size, 0);
  });

  it('carries freshness on the same clock the ghost markers fade on', () => {
    const { mixer, built } = harness();
    // The renderer computes freshness as 1 - age / GHOST_MARKER_DECAY_S; the
    // mixer must forward it untouched, so voice and marker cannot disagree
    // about how stale a contact is.
    const halfway = 0.5;
    mixer.update({ tick: 0, entries: [entry({ id: 8 })] }, 0);
    mixer.update({ tick: 600, entries: [entry({ id: 8, freshness: halfway })] }, 10);
    assert.equal(built[0]!.last.freshness, halfway);
    assert.ok(PERSISTENCE.GHOST_MARKER_DECAY_S > 0);
  });

  it('tells the voice when a fixture is struck, and nothing else of its kind', () => {
    // §3, "Decay": what the server resolved and named as nothing is let go between
    // strikes. A name, or a tier that has not earned one yet, decays as ever. The
    // families are off here, so nothing has a name by the time it is a voice.
    const fixture = { tier: ResolutionTier.Classification, bearing: 0.4, rangeM: 800 };
    const told = (over: Partial<ContactAudioEntry>, freshness: number) => {
      const { mixer, built } = harness();
      mixer.update({ tick: 0, entries: [entry({ id: 1, ...fixture, ...over })] }, 0);
      mixer.update({ tick: 12, entries: [entry({ id: 1, ...fixture, ...over, freshness })] }, 0.2);
      return built[0]!.last.struck;
    };
    for (const tier of [ResolutionTier.Classification, ResolutionTier.Track]) {
      assert.equal(told({ tier }, 1), true);
      assert.equal(told({ tier }, 0.99), false, 'the first snapshot without it is its end');
      for (const named of [
        { faction: Faction.Bathyarch },
        { fauna: FaunaSpecies.Rasp },
        { ordnance: OrdnanceKind.Torpedo },
      ])
        assert.equal(told({ tier, ...named }, 0.99), undefined, 'it has a name, and decays');
    }
    for (const tier of [ResolutionTier.Contact, ResolutionTier.Bearing])
      assert.equal(told({ tier }, 0.99), undefined, 'the mix sorted it before the server had');
  });

  it('gives a fixture no voice between its strikes', () => {
    // News waits two and a half seconds for a voice. Given one in the gap, the water
    // would be held down for an arrival nobody can hear.
    const { mixer, built } = harness(1);
    const other = entry({ id: 1, tier: ResolutionTier.Track });
    const fixture = (freshness: number) =>
      entry({ id: 2, tier: ResolutionTier.Classification, freshness });
    mixer.update({ tick: 0, entries: [other, fixture(1)] }, 0);
    assert.equal(built.length, 1, 'the harness should have refused it');
    mixer.update({ tick: 12, entries: [fixture(0.99)] }, 0.2);
    assert.equal(built.length, 1, 'it was given a voice with nothing to say');
    mixer.update({ tick: 24, entries: [fixture(1)] }, 0.4);
    assert.equal(built.length, 2);
    assert.notEqual(built[1]!.last.breaksInS, undefined, 'and it still arrives when it is heard');
  });

  it('stops the voice it stole, and refuses a contact worth less than the bus', () => {
    const { mixer, built } = harness(2);
    const tracks = [
      entry({ id: 10, tier: ResolutionTier.Track }),
      entry({ id: 11, tier: ResolutionTier.Track }),
    ];
    mixer.update({ tick: 0, entries: tracks }, 0);
    assert.equal(mixer.activeCount, 2);

    // A Tier-1 smear cannot displace a track that is news itself (§12).
    mixer.update(
      { tick: 1, entries: [...tracks, entry({ id: 12, tier: ResolutionTier.Contact })] },
      0.2
    );
    assert.equal(mixer.activeCount, 2);
    assert.equal(built.length, 2);
    assert.ok(built.every((voice) => voice.stopped === false));

    // A track *can* displace a smear.
    const { mixer: m2, built: b2 } = harness(1);
    m2.update({ tick: 0, entries: [entry({ id: 20, tier: ResolutionTier.Contact })] }, 0);
    m2.update({ tick: 1, entries: [entry({ id: 21, tier: ResolutionTier.Track })] }, 0.2);
    assert.equal(b2.length, 2);
    assert.equal(b2[0]!.stopped, true);
    assert.equal(b2[1]!.stopped, false);
  });

  it('drops every voice on clear', () => {
    const { mixer, allocator, built } = harness();
    mixer.update({ tick: 0, entries: [entry({ id: 30 }), entry({ id: 31 })] }, 0);
    mixer.clear(1);
    assert.ok(built.every((voice) => voice.stopped));
    assert.equal(mixer.activeCount, 0);
    assert.equal(allocator.size, 0);
  });
});

/**
 * What gives way to a contact, and for how long (§10, §13, #2229).
 *
 * A skirmish tracks some twenty contacts from its first minutes to its last, so
 * anything that gave way for as long as one was tracked had given way for good.
 */
describe('a contact is news once', () => {
  const step = SIM.TICK_HZ / SIM.ECHO_HZ;
  /** Drive a mixer a snapshot at a time, on one clock. */
  function drive() {
    const { mixer, built, locks } = harness();
    let snapshot = 0;
    const now = (): number => snapshot / SIM.ECHO_HZ;
    const send = (...entries: ContactAudioEntry[]): void => {
      snapshot++;
      mixer.update({ tick: snapshot * step, entries }, now());
    };
    const claims = (): boolean => mixer.rungAt(now()) === 'contact';
    const hold = (seconds: number, ...entries: ContactAudioEntry[]): void => {
      for (let i = 0; i < seconds * SIM.ECHO_HZ; i++) send(...entries);
    };
    return { mixer, built, locks, send, hold, claims, now };
  }

  it('claims the chain when it is first heard, and gives it back while still sounding', () => {
    const { mixer, send, hold, claims } = drive();
    send(entry({ id: 1 }));
    assert.ok(claims(), '§13: a contact arriving');
    hold(NEWS_S + 0.2, entry({ id: 1 }));
    assert.equal(claims(), false, 'the water stayed down for a contact already known');
    assert.equal(mixer.activeCount, 1, 'and it is still sounding');
  });

  it('is news again only when it is known better than it ever was, or comes back', () => {
    const { built, send, hold, claims } = drive();
    const at = (tier: ResolutionTier, freshness = 1) => entry({ id: 1, tier, freshness });
    const said = (): boolean => built[0]!.last.breaksInS !== undefined;
    hold(4, at(ResolutionTier.Bearing));
    // Over the edge of a tier and back is four or five times a minute.
    send(at(ResolutionTier.Contact));
    send(at(ResolutionTier.Bearing));
    assert.equal(said(), false, 'a contact flickering at a tier’s edge is news without end');
    send(at(ResolutionTier.Track));
    assert.ok(said(), 'a track is more than was ever known of it');
    hold(4, at(ResolutionTier.Track));
    // §3: "the return of a sound that was dying is itself a warning".
    hold(1, at(ResolutionTier.Track, 0.9));
    send(at(ResolutionTier.Track));
    assert.equal(said(), false, 'a second’s gap is not a sound that was dying');
    hold(1, at(ResolutionTier.Track, 0.3));
    send(at(ResolutionTier.Track));
    assert.ok(said() && claims());
  });

  it('claims the chain for one that arrives, and not for one it has made out better', () => {
    // §10: "a new contact ducks the score, once, and one already known does not".
    // More than half the news in a match is of a contact already on the chart, and
    // each piece of it had put the water, the score and the crew down again.
    const { built, send, hold, claims } = drive();
    const at = (tier: ResolutionTier) => entry({ id: 1, tier });
    send(at(ResolutionTier.Contact));
    assert.ok(claims());
    assert.equal(built[0]!.last.accent, true, 'an arrival is what is struck harder');
    hold(4, at(ResolutionTier.Contact));
    send(at(ResolutionTier.Bearing));
    assert.equal(built[0]!.last.breaksInS, 0, 'it is said at once');
    assert.notEqual(built[0]!.last.accent, true);
    assert.equal(claims(), false, 'nothing gives way to what is already known');
  });

  it('is told of a creature that turns, families off, and nothing gives way to it', () => {
    // §3, "A creature that has turned". It is one the player already has, so it is
    // said at once and is not an arrival.
    const { built, send, hold, claims } = drive();
    const at = (over: Partial<ContactAudioEntry> = {}) =>
      entry({ id: 1, tier: ResolutionTier.Classification, fauna: FaunaSpecies.Draymaw, ...over });
    hold(4, at());
    assert.equal(built[0]!.last.roused, undefined);
    send(at({ roused: true, turned: true }));
    const { breaksInS, accent, roused, fauna, known } = built[0]!.last;
    assert.equal(breaksInS, 0, 'it is said at once');
    assert.equal(known, undefined, 'and in full');
    assert.notEqual(accent, true);
    assert.equal(roused, true);
    assert.equal(fauna, undefined, 'what it is stays withheld');
    assert.equal(claims(), false);
    hold(NEWS_S + 0.2, at({ roused: true }));
    assert.equal(built[0]!.last.roused, true, 'for as long as it is after something');
    assert.equal(built[0]!.last.known, true);
  });

  it('takes a voice for a creature that turns from one that has nothing new to say', () => {
    const { mixer, built } = harness(1);
    const track = entry({ id: 1, tier: ResolutionTier.Track });
    const creature = entry({ id: 2, tier: ResolutionTier.Classification });
    let tick = 0;
    for (; tick < 4 * SIM.TICK_HZ; tick += 12) {
      mixer.update({ tick, entries: [track, creature] }, tick / SIM.TICK_HZ);
    }
    assert.equal(built.at(-1)!.last.tier, ResolutionTier.Track, 'fixture: the track has it');
    const entries = [track, { ...creature, roused: true, turned: true } as const];
    mixer.update({ tick, entries }, tick / SIM.TICK_HZ);
    assert.equal(built.at(-1)!.last.roused, true);
    assert.equal(built.at(-1)!.stopped, false);
  });

  it('stands a contact back once it is known, unless the player has gone quiet to listen', () => {
    // It is what the next arrival is heard over: level with it, half of them have
    // something the player has known for minutes knocking louder beside them.
    const { mixer, built, send, hold } = drive();
    const at = (tier: ResolutionTier) => entry({ id: 1, tier });
    const stands = (): boolean => {
      const { known, forward } = built[0]!.last;
      return known !== true || forward === true;
    };
    send(at(ResolutionTier.Contact));
    assert.ok(stands(), 'news is heard in full');
    hold(NEWS_S + 0.2, at(ResolutionTier.Contact));
    assert.ok(!stands());
    send(at(ResolutionTier.Bearing));
    assert.ok(stands(), 'and so is what is new about one already known');
    hold(NEWS_S + 0.2, at(ResolutionTier.Bearing));
    assert.ok(!stands());
    mixer.setOpen(true);
    send(at(ResolutionTier.Bearing));
    assert.ok(stands(), '§4: the map fills with what was always there');
    assert.equal(
      built[0]!.last.known,
      true,
      'and it is known for all that, which it is charged as'
    );
  });

  it('holds the claim for the last of them to arrive, and not the first', () => {
    const { mixer, send, now } = drive();
    send(entry({ id: 1 }));
    const first = now();
    while (now() < first + 2) send(entry({ id: 1 }));
    send(entry({ id: 1 }), entry({ id: 2 }));
    assert.equal(mixer.rungAt(first + NEWS_S + 0.5), 'contact');
    assert.equal(mixer.arrivedAt, now());
  });

  it('announces a contact that had to wait for its voice, when it gets one', () => {
    // A bus full of news refuses more of it. Those that waited took their voices
    // together, unsaid, with no accent and nothing giving way to them.
    const { built, send, hold, claims, now } = drive();
    const first = Array.from({ length: 8 }, (_, id) => entry({ id }));
    const late = Array.from({ length: 4 }, (_, id) => entry({ id: 20 + id }));
    send(...first);
    hold(NEWS_S - 0.6, ...first);
    send(...first, ...late);
    assert.equal(built.length, 8, 'the premise: there is no voice for them yet');
    const asked = now();
    while (built.length === 8 && now() < asked + 2) send(...first, ...late);
    // Judged on what was true a tick ago, they waited a tick longer than they had to.
    assert.ok(now() - asked <= 0.4 + 1e-9, 'and they get one the moment the others are old news');
    const spoke = built.slice(8).map((voice) => voice.last);
    assert.deepEqual(
      spoke.map((inputs) => inputs.breaksInS),
      late.map((_, i) => i * ARRIVAL_GAP_S)
    );
    assert.deepEqual(
      spoke.map((inputs) => inputs.accent),
      [true, false, false, false],
      'once for all of them'
    );
    assert.ok(claims());
  });

  it('announces nothing later for one that began to sound when it was no longer news', () => {
    // Nine on a reconnection's first snapshot, and the ninth has the first voice to
    // come free. A minute on, made out better, it was struck and ducked for as
    // though it had only then arrived.
    const { built, send, hold, claims } = drive();
    const first = Array.from({ length: 8 }, (_, id) => entry({ id, tier: ResolutionTier.Track }));
    const ninth = (tier: ResolutionTier) => entry({ id: 9, tier });
    hold(6, ...first, ninth(ResolutionTier.Contact));
    assert.equal(built.length, 8, 'the premise: it has waited past being news');
    const rest = first.slice(1);
    hold(2, ...rest, ninth(ResolutionTier.Contact));
    assert.equal(built.length, 9);
    assert.ok(built[8]!.updates.every((inputs) => inputs.breaksInS === undefined));
    send(...rest, ninth(ResolutionTier.Bearing));
    assert.equal(built[8]!.last.breaksInS, 0, 'that it is made out better is said');
    assert.notEqual(built[8]!.last.accent, true, 'and is not an arrival');
    assert.equal(claims(), false);
  });

  it('gives what a ping finds the ping’s own room, and a crowd that just turns up its own', () => {
    // They land on the ping's snapshot, inside half a second and under its door. As
    // voices that are silent three parts in four, five of them in a trench and the
    // ping were as loud as the exposure strike.
    const crowd = Array.from({ length: 8 }, (_, id) => entry({ id }));
    const { mixer, send, hold, now } = drive();
    send(...crowd);
    const voices = crowd.length * THUMP.DUTY;
    assert.equal(mixer.loadAt(now()), voices, 'and with no ping they arrive as themselves');
    // Each of them, the first as well.
    assert.equal(mixer.loadAt(now(), true), crowd.length, 'eight thumps under a door');
    hold(1, ...crowd);
    assert.equal(mixer.loadAt(now(), true), voices, 'and only while they land');
    const { mixer: alone, send: sendOne, now: then } = drive();
    sendOne(entry({ id: 0 }));
    assert.equal(crowdGain(alone.loadAt(then(), true)), 1, 'one contact is not a crowd');
  });

  it('goes on charging for what a ping found when something else turns up', () => {
    const found = Array.from({ length: 5 }, (_, id) => entry({ id }));
    const { mixer, send, now } = drive();
    send(...found);
    assert.equal(mixer.loadAt(now(), true), found.length, 'the premise');
    send(...found, entry({ id: 9 }));
    assert.equal(mixer.loadAt(now(), true), 6, 'the sixth let go of the charge for the five');
  });

  it('remembers what a hidden tab was sent, and is not told of it on the way back', () => {
    const { mixer, built, send, claims } = drive();
    mixer.miss({ tick: 0, entries: [entry({ id: 1 }), entry({ id: 2 })] }, 0);
    send(entry({ id: 1 }), entry({ id: 2 }));
    assert.equal(claims(), false, 'a glance at another tab, and both were announced');
    assert.ok(built.every((voice) => voice.last.breaksInS === undefined));
    // And no more so once neither is news by its own clock.
    for (let i = 0; i < 20; i++) send(entry({ id: 1 }), entry({ id: 2 }));
    const { mixer: other, send: sendOther, claims: otherClaims } = drive();
    other.miss({ tick: -100 * step, entries: [entry({ id: 1 })] }, 0);
    sendOther(entry({ id: 1 }));
    assert.equal(otherClaims(), false, 'what happened behind a hidden tab was announced on return');
    assert.equal(claims(), false);
  });

  it('does not announce an echo, which is all a reconnection finds of what has gone', () => {
    // The chart keeps its ghosts through a lost signal, and the picture starts
    // again from nothing: each of them was a contact arriving as it left.
    const { mixer, send, claims } = drive();
    send(entry({ id: 1, freshness: 0.6 }));
    assert.equal(claims(), false);
    assert.equal(mixer.activeCount, 0, 'a voice was opened for something that is over');
    send(entry({ id: 1, freshness: 0.6 }), entry({ id: 2 }));
    assert.ok(claims());
    assert.equal(mixer.activeCount, 1);
  });

  it('says several arrivals in turn, the one worth most first', () => {
    const { built, send } = drive();
    send(
      entry({ id: 1, tier: ResolutionTier.Contact }),
      entry({ id: 2, tier: ResolutionTier.Bearing, rangeM: 100 }),
      entry({ id: 3, tier: ResolutionTier.Track, rangeM: 3000 }),
      entry({ id: 4, tier: ResolutionTier.Track, rangeM: 200 })
    );
    // Known best and then nearest: a track far off before a bearing close by.
    const said = built.map((voice) => [voice.last.rangeM, voice.last.breaksInS]);
    assert.deepEqual(said, [
      [200, 0],
      [3000, ARRIVAL_GAP_S],
      [100, 2 * ARRIVAL_GAP_S],
      [undefined, 3 * ARRIVAL_GAP_S],
    ]);
    send(entry({ id: 1, tier: ResolutionTier.Contact }));
    assert.equal(
      built.find((voice) => voice.last.tier === ResolutionTier.Contact)!.last.breaksInS,
      undefined,
      'and once'
    );
  });

  it('locks when the renderer says so and at no other time', () => {
    // Its brackets close on the same word. A voice that decided for itself, once
    // for each voice it was, agreed with them half the time.
    const { locks, send, now } = drive();
    const track = (lockInS?: number) =>
      entry({ id: 1, tier: ResolutionTier.Track, ...(lockInS === undefined ? {} : { lockInS }) });
    send(track(1.7));
    assert.deepEqual(
      locks.map((lock) => lock.at),
      [now() + 1.7]
    );
    send(track());
    assert.equal(locks.length, 1, 'held, it does not lock again');
    send(entry({ id: 2, tier: ResolutionTier.Classification, lockInS: 0 }));
    assert.equal(locks.length, 1, 'no tier below a track can have one');
  });

  it('locks a track that has no voice, as loud as one that has', () => {
    // Brackets close for every track that is acquired, and the bus holds eight.
    // Sounded through its contact's voice, one lock in six would be brackets alone.
    const { mixer, locks, send, hold } = drive();
    const held = Array.from({ length: 8 }, (_, id) => entry({ id, tier: ResolutionTier.Track }));
    hold(4, ...held);
    const back = entry({ id: 9, tier: ResolutionTier.Track, rangeM: 900, freshness: 0.6 });
    hold(1, ...held, back);
    const regained = { ...back, freshness: 1, lockInS: 0 };
    send(...held, regained);
    assert.equal(mixer.activeCount, 8, 'the premise: it has none');
    assert.equal(locks.length, 1);
    assert.equal(locks[0]!.level, levelFor(regained));
  });

  it('keeps an echo and a lock where their contact is, until they land', () => {
    // Up to three seconds go by, and a player who has just pinged looks round.
    // Fixed where the contact was, it answered in one ear and stood in the other.
    const { mixer, locks, send, now } = drive();
    const at = (bearing: number, over: Partial<ContactAudioEntry> = {}) =>
      entry({ id: 1, tier: ResolutionTier.Track, bearing, ...over });
    send(at(0.2, { lockInS: 1 }));
    const echo = new FakeComing(now() + 1, panFor(ResolutionTier.Track, 0.2));
    mixer.follow(1, echo.at, echo);
    send(at(2.6));
    assert.equal(echo.pan, panFor(ResolutionTier.Track, 2.6));
    assert.equal(locks[0]!.pan, echo.pan, 'both are where the contact is now');
    mixer.setSpatialisation('mono');
    send(at(2.6));
    assert.equal(echo.pan, 0, 'and in the middle in mono, like everything else');
    mixer.setSpatialisation('stereo');
    for (let i = 0; i < SIM.ECHO_HZ; i++) send(at(1));
    const landed = echo.pan;
    send(at(3));
    assert.equal(echo.pan, landed, 'one already sounding is not swung about');
  });

  it('lets go of a lock that is called off, and of no echo', () => {
    // A hull the ping found and lost was told as a track a second after it had gone,
    // with no brackets closing. Its echo is on its way whatever has become of it.
    const { mixer, locks, send, now } = drive();
    const track = (id: number, over: Partial<ContactAudioEntry> = {}) =>
      entry({ id, tier: ResolutionTier.Track, ...over });
    send(track(1, { lockInS: 2 }), track(2, { lockInS: 2.1 }));
    const echo = new FakeComing(now() + 2, 0);
    mixer.follow(1, echo.at, echo);
    const gone = track(1, { freshness: 0.99 });
    mixer.update({ tick: 24, entries: [gone, track(2)], calledOff: [1] }, now() + 0.2);
    assert.deepEqual(
      locks.map((lock) => lock.dropped),
      [true, false]
    );
    assert.equal(echo.dropped, false);
  });

  it('is not answered on return for what it pinged before the tab was hidden', () => {
    // The clock they are on has stopped, so ten minutes later they were still two
    // seconds off, over a chart that had been empty for nine of them.
    const { mixer, locks, send, now } = drive();
    send(entry({ id: 1, tier: ResolutionTier.Track, lockInS: 2 }));
    const echo = new FakeComing(now() + 2, 0);
    mixer.follow(1, echo.at, echo);
    mixer.miss({ tick: 24, entries: [entry({ id: 1, tier: ResolutionTier.Track })] }, now());
    assert.ok(locks[0]!.dropped && echo.dropped);
  });

  it('lets go of what is still to land when the picture is gone, and of nothing else', () => {
    const { mixer, locks, send, now } = drive();
    send(entry({ id: 1, tier: ResolutionTier.Track, lockInS: 2 }));
    send(entry({ id: 2, tier: ResolutionTier.Track, lockInS: 0 }));
    mixer.letGo(now());
    assert.deepEqual(
      locks.map((lock) => lock.dropped),
      [true, false]
    );
    assert.equal(mixer.activeCount, 0);
  });
});

describe('pan authority', () => {
  it('centres a Tier-1 contact whatever bearing it is handed', () => {
    // Defence in depth. The mixer already withholds bearing at Tier 1; this
    // asserts the voice would refuse it even if a future change stopped
    // withholding, because "panning is a claim about bearing" (§2) and Tier 1
    // has none to claim.
    for (const bearing of [0, Math.PI / 2, Math.PI, -0.8]) {
      assert.equal(panFor(ResolutionTier.Contact, bearing), 0);
    }
  });

  it('pans a blurred Tier-2 bearing at less than full authority', () => {
    // The acceptance criterion of #102: pan precision never exceeds the
    // tier's positional precision. Tier 2's position is already wrong by
    // BEARING_BLUR_FRACTION server-side, so a hard pan would present a guess
    // as a fix.
    const due_east = 0;
    const two = panFor(ResolutionTier.Bearing, due_east);
    const three = panFor(ResolutionTier.Classification, due_east);
    const four = panFor(ResolutionTier.Track, due_east);

    assert.ok(two > 0 && two < 1, `expected partial authority, got ${two}`);
    assert.equal(three, 1);
    assert.equal(four, 1);
    assert.ok(Math.abs(two) < Math.abs(three));
  });

  it('maps azimuth onto the horizontal axis, not the vertical one', () => {
    // East is right, west is left, and due north is centred — the axis the
    // player actually sees. sin() here would silently transpose the mix.
    assert.equal(panFor(ResolutionTier.Track, 0), 1);
    assert.equal(panFor(ResolutionTier.Track, Math.PI), -1);
    assert.ok(Math.abs(panFor(ResolutionTier.Track, Math.PI / 2)) < 1e-9);
  });

  it('centres anything with no bearing at all', () => {
    assert.equal(panFor(ResolutionTier.Track, undefined), 0);
    assert.equal(panFor(ResolutionTier.Classification, undefined), 0);
  });
});
