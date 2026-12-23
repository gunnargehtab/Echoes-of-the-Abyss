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
import { Biome, Faction, PERSISTENCE, ResolutionTier, SIM } from '@echoes/shared';
import {
  ARRIVAL_GAP_S,
  ContactMixer,
  NEWS_S,
  type ContactAudioEntry,
  type VoiceLike,
} from '../src/audio/contactMixer.ts';
import { panFor, type VoiceInputs } from '../src/audio/contactVoice.ts';
import { VoiceAllocator } from '../src/audio/voiceAllocator.ts';

class FakeVoice implements VoiceLike {
  readonly updates: VoiceInputs[] = [];
  stopped = false;
  readonly load = 1;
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

function harness(capacity?: number) {
  const built: FakeVoice[] = [];
  const allocator = new VoiceAllocator(capacity);
  const mixer = new ContactMixer(allocator, () => {
    const voice = new FakeVoice();
    built.push(voice);
    return voice;
  });
  return { mixer, allocator, built };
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
    const { mixer, built } = harness();
    let snapshot = 0;
    const send = (...entries: ContactAudioEntry[]): void => {
      mixer.update({ tick: ++snapshot * step, entries }, snapshot / SIM.ECHO_HZ);
    };
    const claims = (): boolean => mixer.rungAt(snapshot / SIM.ECHO_HZ) === 'contact';
    const hold = (seconds: number, ...entries: ContactAudioEntry[]): void => {
      for (let i = 0; i < seconds * SIM.ECHO_HZ; i++) send(...entries);
    };
    return { mixer, built, send, hold, claims };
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
    const { send, hold, claims } = drive();
    const at = (tier: ResolutionTier, freshness = 1) => entry({ id: 1, tier, freshness });
    hold(4, at(ResolutionTier.Bearing));
    // Over the edge of a tier and back is four or five times a minute.
    send(at(ResolutionTier.Contact));
    send(at(ResolutionTier.Bearing));
    assert.equal(claims(), false, 'a contact flickering at a tier’s edge is news without end');
    send(at(ResolutionTier.Track));
    assert.ok(claims(), 'a track is more than was ever known of it');
    hold(4, at(ResolutionTier.Track));
    // §3: "the return of a sound that was dying is itself a warning".
    hold(1, at(ResolutionTier.Track, 0.9));
    send(at(ResolutionTier.Track));
    assert.equal(claims(), false, 'a second’s gap is not a sound that was dying');
    hold(1, at(ResolutionTier.Track, 0.3));
    send(at(ResolutionTier.Track));
    assert.ok(claims());
  });

  it('remembers what a hidden tab was sent, and is not told of it on the way back', () => {
    const { mixer, send, claims } = drive();
    mixer.miss({ tick: 0, entries: [entry({ id: 1 }), entry({ id: 2 })] });
    // Long enough that neither is still news by its own clock.
    for (let i = 0; i < 20; i++) send(entry({ id: 1 }), entry({ id: 2 }));
    const { mixer: other, send: sendOther, claims: otherClaims } = drive();
    other.miss({ tick: -100 * step, entries: [entry({ id: 1 })] });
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
    const { built, send } = drive();
    const track = (lockInS?: number) =>
      entry({ id: 1, tier: ResolutionTier.Track, ...(lockInS === undefined ? {} : { lockInS }) });
    send(track(1.7));
    assert.equal(built[0]!.last.lockInS, 1.7);
    send(track());
    assert.equal(built[0]!.last.lockInS, undefined, 'held, it does not lock again');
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
