/**
 * One contact, as a sound — docs/audio-direction.md §3.
 *
 *   source → biome filter → (delay tap) → panner → gain → contact bus
 *
 * and beside it, from Tier 2 up, the tail its water gives it (`tail.ts`).
 *
 * The rule this file exists to protect is §3's "Panning is information":
 *
 *   "Stereo position is the player's ear reporting a bearing, and at Tier 1
 *    the server has not given them one."
 *
 * So a Tier-1 voice is mono, centred and level-locked, and it is the only
 * sound in the game with that treatment — which is what makes it instantly
 * identifiable as *something is out there and I do not know where*. Panning it
 * would not be a cosmetic liberty; it would be the mix inventing a bearing the
 * player never earned, which is the same class of error as a maphack.
 *
 * The same logic governs pitch: Tier 1 must not "change pitch with range",
 * because range is also something the server did not send at that tier.
 */

import {
  ResolutionTier,
  THERMOCLINE,
  type Biome,
  type Faction,
  type FaunaSpecies,
  type OrdnanceKind,
} from '@echoes/shared';
import { voicingFor, type BiomeVoicing } from './biome.ts';
import { Layer, perBlock } from './layer.ts';
import { lcg } from './menuBed.ts';
import { createNoiseSource, nextShare, startNoise } from './noise.ts';
import { Tail } from './tail.ts';
import { identityFor, timbreFor, type ContactTimbre, type Mechanism } from './timbre.ts';

/**
 * Refresh snap, seconds. §3: back "to full level in 80 ms — the return of a
 * sound that was dying is itself a warning." A time constant is a third of that:
 * at 80 ms itself the voice was still 4 dB short when the warning was due.
 */
const REFRESH_SNAP_S = 0.08 / 3;

/** §3: a fading contact's loop period lengthens by up to this much. */
const DECAY_PERIOD_STRETCH = 0.4;

/** Beyond this the level floor is reached; distances are in metres. */
const FALLOFF_REFERENCE_M = 900;

/**
 * TUNABLE — the range at which the water has taken half the voice's low-pass
 * corner, metres. §3 asks for it by name, "low-pass and level track distance",
 * and until #2229 only the level did.
 */
const VEIL_REFERENCE_M = 1800;

/**
 * As far down as range and the layer may take that corner, Hz. TUNABLE.
 *
 * Over the thump's own partials, the highest of which is 216 Hz: what distance
 * takes is the water's part of the sound, and a contact a small speaker can no
 * longer find for the low-pass is not further off, it is gone.
 */
const VEIL_FLOOR_HZ = 320;

/**
 * How much of the biome's band each tier lets through, 0-1 — §3's veil.
 *
 * The three steps are the resolution ladder, heard. Tier 3 is "still lightly
 * veiled" and Tier 4 is not, and with §8's families off (their default, #731)
 * this is the whole of what tells them apart by ear: the same thump and the
 * same wash, coming out from behind the water. It names nothing, so it may
 * sound whether or not the families do.
 *
 * The thermocline can stand in front of Tiers 3 and 4 as well (`across`). Only behind it
 * is either duller than a Tier-2 contact as far off in the same water.
 */
export const VEIL: Readonly<Record<ResolutionTier, number>> = {
  [ResolutionTier.Silent]: 0.45,
  [ResolutionTier.Contact]: 0.45,
  [ResolutionTier.Bearing]: 0.45,
  [ResolutionTier.Classification]: 0.72,
  [ResolutionTier.Track]: 1,
};

/**
 * The unclassified thump's partials — §11's speaker profile (#663).
 *
 * §3 gives Tier 1 and Tier 2 "a low pressure-thump, 40-90 Hz", and a bare sine
 * down there is a sound a phone speaker cannot make. It answers 55 Hz with
 * excursion instead of output, and the excursion returns as intermodulation
 * over the bands that do carry information. Measured, seven tracked Tier-1
 * contacts put 98% of their energy below 60 Hz (tools/audio-meter) — seven
 * voices' worth of the primary information channel arriving at the reporting
 * device as a hum and nothing else.
 *
 * §11 names the fix in as many words: the speaker profile "preserves the
 * 40-160 Hz contact band by adding harmonics rather than relying on
 * fundamentals no laptop can reproduce". So the fundamental stays exactly
 * where §3 put it and the series carries it — 55 Hz is still *sent*, and a
 * system that can reproduce it still gets the weight; a phone gets 110 and 165
 * and the ear supplies the rest.
 *
 * **The same series for every unclassified contact**, which is the point: §3
 * forbids these tiers from carrying class information in their timbre, and a
 * fixed harmonic series says no more about what a contact is than a sine did.
 *
 * Amplitudes rather than proportions, and they carry the thump's weight: the
 * oscillator's gain peaks at `DRIVE_LEVEL.THUMP_PEAK`, under every family's own
 * strike before that family's `level`, so how hard a thump lands is set here.
 */
export const THUMP_PARTIALS = [0.6, 0.85, 0.42] as const;

/** How far a voice's pitch may stand from the family's, cents either way. */
const DETUNE_CENTS = 8;

/** The biome's second arrival: how loud it is, and how fast the tap shuts, seconds. */
const TAP = { LEVEL: 0.35, CLOSE_S: 0.012 } as const;

/** The thump's fundamental, Hz — §3's 40-90 Hz, Tier 1 and everything above it. */
const TIER_HZ = { CONTACT: 55, BEARING: 72 } as const;

/** §3's wait from one thump to the next, seconds: "irregular period 1.2-2.5 s". */
const THUMP_WAIT = { LEAST_S: 1.2, MOST_S: 2.5 } as const;

/** How often that comes to, on average: what a family's rate is set against (`tailOf`). */
const THUMPS_A_SECOND = 2 / (THUMP_WAIT.LEAST_S + THUMP_WAIT.MOST_S);

/**
 * The same wait for a creature that has turned on something — §3, "A creature that
 * has turned". TUNABLE.
 *
 * All of it under the shortest wait there is otherwise, so two thumps are enough to
 * tell, and no less irregular for its length: a steady one would be a beat (§8).
 */
export const ROUSED_WAIT = { LEAST_S: 0.6, MOST_S: 1.1 } as const;

/** Built per context and cached; a wave is immutable and every voice wants it. */
const THUMP_WAVE_BY_CONTEXT = new WeakMap<AudioContext, PeriodicWave>();

function thumpWave(context: AudioContext): PeriodicWave | null {
  const cached = THUMP_WAVE_BY_CONTEXT.get(context);
  if (cached !== undefined) return cached;
  try {
    const real = new Float32Array(THUMP_PARTIALS.length + 1);
    const imag = new Float32Array(THUMP_PARTIALS.length + 1);
    for (let n = 0; n < THUMP_PARTIALS.length; n++) imag[n + 1] = THUMP_PARTIALS[n]!;
    const wave = context.createPeriodicWave(real, imag, { disableNormalization: true });
    THUMP_WAVE_BY_CONTEXT.set(context, wave);
    return wave;
  } catch {
    // No createPeriodicWave: the voice keeps its sine, which is the old
    // behaviour rather than silence.
    return null;
  }
}

/**
 * The oscillator's level, by what the tier is allowed to say, and how far a
 * drive-signature pulse lifts it.
 *
 * Named because `strike` has to anchor to the level rather than read one back
 * — see the comment there for what reading it back cost.
 */
const DRIVE_LEVEL = {
  /** Tier 3+: the faction's drive signature (§8). */
  CLASSIFIED: 0.5,
  /** How far a pulse lifts the voice above its own level. */
  BUMP: 1.6,
  /**
   * What is left of an unclassified voice between one thump and the next.
   *
   * Nearly nothing, and that is the fix (#2229). It was 0.35, with a 1.6x bump
   * on it: a 55 Hz tone held for as long as the contact was tracked, wobbling
   * by 3.4 dB. §3 asks for "a low pressure-thump ... irregular period", which
   * is an event, and what it got was a drone. Seven of them were a chord of
   * hum, and "humming" is the word #663 was reported in, three times.
   */
  THUMP: 0.02,
  /** How hard a thump lands. As loud at its own instant as the drone was. */
  THUMP_PEAK: 0.56,
  /**
   * How much harder the first one lands when the contact has just arrived.
   *
   * §10: "No stingers on detection. The contact voice is the stinger." It has to
   * be able to be one. Among the voices a skirmish carries, a detection that
   * lands like the rest of them went unheard four times in five (#2229).
   */
  NEWS: 1.4,
} as const;

/**
 * How far a contact stands back once it is no longer news, linear — §3, "News".
 * TUNABLE.
 *
 * It is what the next arrival has to be heard over. Range alone puts six decibels
 * between two contacts, so struck three harder a new one would still be under something
 * the player has known for minutes, half of the time (#2229). Five makes it one in
 * nine. It leaves a contact two and a half kilometres off eight or more clear of the
 * rest of the mix where its thump is strongest, in any water, and five at SIG 90, where
 * being drowned out is the point (§4).
 */
const KNOWN_LEVEL = 0.56;

/**
 * What the bus is charged for a family's voice brought forward, of its full power.
 * TUNABLE, between two faults (`ContactVoice.load`).
 *
 * Charged as though it stood back, as a thump is, eight of them came forward by all
 * of the 5 dB, on top of a bus they already filled. Charged in full they would not
 * come forward at all. At half it is by three, and one or two alone still get all five.
 */
const FORWARD_COST = 0.5;

/**
 * A thump's shape, seconds — §3's "low pressure-thump". TUNABLE.
 *
 * Pressure arriving rather than a drum being hit: it swells in over a period
 * of its own fundamental, holds, and lets go, and its pitch lands a third
 * sharp and settles. The same shape at every range and on every contact, so it
 * says nothing about either.
 */
export const THUMP = {
  RISE_S: 0.018,
  HOLD_S: 0.05,
  DECAY_S: 0.14,
  SHARP: 1.35,
  SETTLE_S: 0.04,
  /**
   * How much of the time a thumping voice is really sounding: a thump and its
   * wash against §3's period. What `load` charges the bus for it.
   */
  DUTY: 0.25,
  /**
   * The most a voice may hold its first thump back, so contacts resolved on one
   * tick do not land on one sample. Inside §2's 30 ms onset, which is the
   * bound on it.
   */
  SCATTER_S: 0.025,
} as const;

/** The thump's `DUTY` at that wait: the same thump, oftener. */
const ROUSED_DUTY =
  (THUMP.DUTY * (THUMP_WAIT.LEAST_S + THUMP_WAIT.MOST_S)) /
  (ROUSED_WAIT.LEAST_S + ROUSED_WAIT.MOST_S);

/**
 * Tier 2's "filtered wash" — water moved by whatever the thump came off. TUNABLE.
 *
 * It follows the thump in and outlasts it, over a little that never leaves.
 * Carried by every tier from 2 up: it is where the voice's low-pass can be
 * heard working, so it is what says how far and how veiled (`VEIL`), and a
 * contact that lost it on being classified would sound like less is known
 * about it rather than more. Across the thermocline most of it does go, since
 * what has just been learnt is that the contact is on the far side (§9).
 *
 * `DECAY_S` is SPEC, for it is all the tail there is in kelp: 60 dB in three quarters of a
 * second, against §9's ~0.8. It is the last of a contact in the ruins too, and in the other
 * four what is heard after it is the water's (`tail.ts`). It took 2.2 s, which was a tail in
 * itself, and the same one in kelp as in the open (#2239).
 */
export const WASH = { REST: 0.05, PEAK: 0.42, RISE_S: 0.09, HOLD_S: 0.26, DECAY_S: 0.11 } as const;

/**
 * How far past the caller's own clock a mechanism's events are placed, seconds.
 *
 * `update` is called once per Echo tick — 5 Hz, 0.2 s — because that is when a
 * contact's *state* arrives (§12: "contacts arrive on the tick; anything
 * smoother implies knowledge the server did not send"). Emitting an event only
 * at the instant the caller happens to ask quantises every mechanism onto that
 * grid, and §8.1's fastest family does not survive it. The Directorate's 9 Hz
 * has a period of 0.092-0.131 s, every value of it shorter than one tick, so
 * every click landed on the next tick and the swarm rendered as one click per
 * snapshot. On a caller ticking at an exact 5 Hz that is a perfect 0.2000 s
 * metronome — the beat §8 reserves to the Consortium, at the same interval as
 * the ordnance screw at the short end of its own wander, which §8.1 forbids by
 * name and in that direction. A live client's snapshots arrive on the network
 * rather than on a timer, so there it was one click per snapshot at whatever
 * interval the snapshots came in at — not a metronome, and not a mechanism
 * either: a rate the wire chose rather than one §8 did.
 *
 * So a family's events are placed on the audio clock ahead of the caller
 * instead, which is what #731 asks for in as many words — "clicks inside a
 * tick would need their own scheduling, not the tick's amplitude bump". What
 * that buys past the clicks is that **what a mechanism sounds like stops
 * depending on how often it is asked**: given the same contact state, one voice
 * lands the same events at the same instants whether the caller runs at 5 Hz or at 60, which
 * is what makes §8.1's separation a property of the mix rather than of its
 * driver. "Given the same state" is not a hedge — §3's decay stretches the
 * period, and freshness is delivered by the tick, so a caller that sampled it
 * more often would be reading a curve nobody sent.
 *
 * None of it abandons §12's tick alignment. What arrives on the tick is what
 * the server sent — tier, bearing, range, freshness — and an event train adds
 * nothing to it: its rate and its strength are the family's own row and the
 * clock, and its wander is the voice's own draw. The one term of the train that *is* server state is §3's decay
 * stretch, which comes off `inputs.freshness` and therefore changes on the
 * tick and nowhere else, so the train still tells the player nothing the tick
 * had not already told them. §12's own preamble asks for "sample-accurate
 * scheduling" on this bus, which is the thing being used here.
 *
 * Longer than one tick so the train never runs dry between updates, and no
 * longer than it has to be, because everything inside the horizon is committed
 * — a contact that drops below Tier 3 must not go on sounding its family, so
 * see the cancellation in `update`.
 */
const EVENT_HORIZON_S = 0.3;

/**
 * How many layers a swarm's one event is made of — §8's "layered voices".
 *
 * The Directorate is "many small things agreeing ... clicks that phase into
 * unison as cohorts converge — you hear them *organise*", so a swarm event is
 * not one click but a cluster of three, and what converges is *when they land*.
 * The family's own rate is still the rate of the cluster, which is what keeps
 * `rateHz` meaning what its docblock says and keeps §8.1's period band a
 * description of what the mix renders.
 */
export const SWARM_LAYERS = 3;

/**
 * How often a swarm's layers come back into step, Hz.
 *
 * Slow on purpose. §8 asks the player to *hear* them organise, which is a
 * thing that happens over seconds — a cluster that tightened and scattered
 * inside one period would be a timbre, not an event anyone could follow. At
 * 0.19 Hz the cycle is 5.3 seconds — spread, closing, together, opening again
 * — which is about the rate a held note is heard to phase against another.
 */
export const SWARM_ORGANISE_HZ = 0.19;

/**
 * How hard one layer of a fully scattered cluster lands, 0-1.
 *
 * Three sources arriving together are louder than three spread out, and an
 * `AudioParam` timeline cannot say so on its own: two `setValueAtTime` writes
 * at the same instant do not sum, the later one simply wins. So the summing
 * the graph cannot do is modelled here — a cluster's clicks are quieter while
 * it is spread and reach the full drive-signature bump when it closes — and
 * the level is a consequence of the spread rather than a second oscillator
 * with its own opinion. Not zero, because a layer out of step is still a layer
 * that clicked: §8's swarm thins, it does not go silent.
 */
const SWARM_SCATTER_FLOOR = 0.45;

/**
 * A reciprocating cycle, in strikes, and how hard the second of them lands.
 *
 * §8 gives the Consortium "machinery under load; steel, reciprocating", and a
 * reciprocating machine has a stroke and a return — two events in one cycle,
 * the second of them the mass coming back with no load behind it. Until now
 * the mix built one strike and called the repetition the mechanism, which is
 * the same event shape the breathing, swell and screw families have at a
 * different rate: the EQ-curve distinction §8 opens by ruling out. (Not the
 * swarm, whose cluster #742 had already built, and not the drone, which never
 * strikes at all.)
 *
 * **The two strikes are exactly evenly spaced, and that is a choice with
 * reasons rather than the only placement §8.1 admits.** One uneven placement
 * survives a full check against every other family's band: a 0.3675/0.4658 s
 * lope. Even spacing was taken over it for two reasons, neither of them that
 * the lope is forbidden:
 *
 * - §8 makes this "the only faction with a *beat*", and this repository
 *   already reads that as an unwavering interval between strikes:
 *   `contactTimbre.test.ts` holds the Consortium's period spread under 1e-6,
 *   and did so before this mechanism existed. An uneven split fails that test,
 *   so taking one means re-deciding what §8's beat is measured over. That is a
 *   design call and not an unattended run's to make.
 * - The lope is 1.27:1, which is a limp rather than machinery under load.
 *
 * A second placement looks admissible and is not, recorded because it is where
 * this argument first went wrong. A short knock threaded through the gap
 * between the swarm and the screw — 0.1567-0.1615 s, then the 0.672-0.677 s
 * balance of the cycle — clears both neighbours *interval by interval*. But
 * §8.1 separates families by their **band**, "its rate, widened by its own
 * wander", and a knock gives the Consortium a band from 0.157 to 0.677 s that
 * swallows the screw's 0.194-0.306 s whole. Implemented in a scratch tree it
 * fails `renders no two mechanisms at the same interval` in exactly those
 * terms. A family owning two disjoint bands is a reading of §8.1 this
 * repository does not take, and taking it would be a design call of its own.
 *
 * What even spacing buys is that no instant in this train moves at all. The
 * cycle is carried by *what the strikes are*, so §8.1's separation over
 * rendered intervals is untouched by construction rather than re-argued.
 *
 * What tells the two strikes apart is the shape first and the level a distant
 * second, and the arithmetic is worth stating because it is slighter than it
 * looks. The return's decay is an eighth of the stroke's — 22 ms against
 * 180 ms — and its hold a fifth. Its *peak* is 1.80 dB under the stroke's,
 * which is the one figure here the family owns outright.
 *
 * What it actually *steps* is less again, and is a range rather than a number.
 * `update` writes a level ramp on this same param every tick, and an
 * `AudioParam` event supersedes the strike's own decay from the instant it
 * starts, so the level between strikes is aligned to whoever is asking.
 * Replayed off the recorded timeline over 30 s: at the engine's 5 Hz the
 * return steps 1.29-1.57 dB and the stroke 3.79-4.08 dB; at 60 Hz, 1.30-1.36
 * and 3.79-3.80. The 5 Hz spread is the wider because the train does not
 * divide that tick — 0.4167 s is 2.0833 of them, so the phase walks and the
 * level before a return takes seven values. **The shape is doing almost all of
 * the work**, at either rate.
 *
 * Two earlier drafts got that number wrong in two different ways, and both are
 * worth naming because the next reader will reach for the same shortcuts.
 * 0.533 and 1.72 dB read the strike's envelope in isolation, as though nothing
 * else wrote to the param. 0.5571 and 1.34 dB were one strike out of the
 * twelve, quoted as a steady state. What *is* steady is the strikes' own
 * instants and peaks, and they are what §8.1 separates on.
 *
 * **Whether any of it reads as a knock on a phone speaker is not settled
 * here**: #731's acceptance criterion is a listening test on the reporting
 * device, and nothing in this file stands in for it.
 *
 * `RETURN_LIFT` is **the one number here with no doc-side argument** — a half,
 * because a return is the unloaded half of the cycle, and §8 does not say by
 * how much. On the oscillator's own gain it stays clear of the unclassified
 * thump's peak. That does not make it louder than a thump: the family's `level`
 * comes after, and at the output both strikes peak under one (#2254). What says
 * Tier 3 there is the mechanism and its pitch.
 */
export const RECIPROCATING = { STROKES: 2, RETURN_LIFT: 0.5 } as const;

/**
 * The two shapes an event is heard as, in seconds: a breath and a tick.
 *
 * Every mechanism used to ease back over 0.18 s. On a family whose events are
 * 0.111 s apart that is a tail longer than the gap — each bump was still 81%
 * of the way up when the next arrived, so the swarm was never a train of
 * clicks at all, but a continuous 140 Hz tone with a tremolo on it. §8 asks
 * the Directorate for "chitin ticks", and a tick is a transient: at the
 * densest the cluster gets, a third of the family's period, a tick is down to
 * 19% of itself when the next click lands and the breath is still at 81%.
 * That ratio is the whole difference between a click train and a texture, and
 * it is what `contactTimbre.test.ts` holds rather than the constant.
 *
 * The breath is the other three striking families', plus the Consortium's own
 * stroke, and is unchanged. §8's drive signature there is "the same thing
 * breathing", and a breath that was over in 22 ms would be a tick by another
 * name.
 *
 * The one family that uses both is the Consortium, and it uses them to say
 * which half of its cycle a strike is: the loaded stroke rings and the return
 * knocks (`RECIPROCATING`). That is not a third shape, and it is the reason
 * the pair is exported as a table rather than as one shape per mechanism.
 */
export const ENVELOPE = {
  BREATH: { holdS: 0.02, decayS: 0.18 },
  TICK: { holdS: 0.004, decayS: 0.022 },
} as const;

/**
 * The period between one event of a mechanism and the next.
 *
 * Drawn once an event and never read off a clock, the caller's or the audio
 * one. So `scheduleEvents` can walk a train forward past the horizon without
 * the shape of it depending on who asked or when, and every voice wanders by
 * itself.
 */
function periodAfter(
  timbre: ContactTimbre | null,
  draw: () => number,
  freshness: number,
  roused: boolean
): number | null {
  // `timbre` is null exactly when `update` found no family to sound — below
  // Tier 3, or at Tier 3 with no identity — and both want the wandering thump
  // rather than any mechanism's period. §3: "irregular period 1.2-2.5 s".
  //
  // Drawn, and by each voice for itself. It was a slow sine read off the clock,
  // and a wait that depends on the moment it begins at settles into a round: every
  // train repeated itself each eight thumps, to a thirtieth of a second, for as long
  // as its contact was tracked. All of them settled into the same one, so a third
  // of all pairs took strict turns for minutes on end, which is a beat, and a beat
  // is the Consortium's (§8, #2229).
  //
  // And a fading contact wanders less, because §3 wants it heard to *slow*: the
  // wander alone moves an interval by twice what the slowing does, and half of
  // all fading trains did not sound as though they were slowing at all.
  if (timbre === null) {
    const { LEAST_S, MOST_S } = roused ? ROUSED_WAIT : THUMP_WAIT;
    return (LEAST_S + MOST_S) / 2 + (draw() - 0.5) * (MOST_S - LEAST_S) * freshness;
  }
  if (timbre.rateHz <= 0) return null;
  // A family's wander is drawn for the thump's reason. Off the clock, ordnance
  // repeated itself every seven events and the Directorate every sixteen, and two
  // voices of either could fall into step (#2246). The Consortium's wander is
  // nothing, so whatever it draws its period is exact.
  return (1 / timbre.rateHz) * (1 + (draw() - 0.5) * timbre.jitter);
}

/**
 * How much of a tail one event leaves, against an ordinary thump's — §9, "The tails".
 *
 * None gives its water more than a thump does, so what strikes oftener than one leaves less
 * each time: by the root, since what is held to is power and this is a level. The quickest
 * come out some way under it, because their strikes have one gain between them and do not
 * add.
 */
function tailOf(timbre: ContactTimbre | null, roused: boolean): number {
  const { LEAST_S, MOST_S } = roused ? ROUSED_WAIT : THUMP_WAIT;
  const rateHz = timbre?.rateHz ?? 2 / (LEAST_S + MOST_S);
  return Math.min(1, Math.sqrt(THUMPS_A_SECOND / rateHz));
}

/**
 * How far apart a swarm cluster's layers land at one instant, seconds.
 *
 * Zero when they are in unison and a third of the family's period when they
 * are fully scattered, which is exactly even spacing — so a scattered cluster
 * is a steady train at three times the family rate, and a closed one is a
 * single harder click at the family rate. That is the whole of "you hear them
 * organise", and it is in *when the clicks land* rather than in a level.
 *
 * A pure function of the cluster's own cycle position rather than of the
 * clock, which is the decision on #731: absolute time is the same number for
 * every voice reading it, so every cohort in the water converged on the same
 * instant forever. Two contacts 77 ms apart tracked each other's spread to
 * within 3 ms, which is a synthesizer rather than a swarm. The phase is
 * carried per voice and walked along that voice's own event train
 * (`organisePhase`).
 *
 * Driver-independent on `strokePhase`'s own terms and no stronger: given the
 * same train start, a 5 Hz and a 60 Hz caller get the same clusters. The start
 * is still the caller's tick, so two callers that noticed the same promotion
 * on different ticks differ from the first cluster on — which absolute time
 * did not, and which is the price of the phase being the cohort's.
 */
function swarmSpread(period: number, phase: number): number {
  const closed = (1 + Math.cos(2 * Math.PI * phase)) / 2;
  return ((1 - closed) * period) / SWARM_LAYERS;
}

/**
 * Authority a tier has over stereo position, 0-1.
 *
 * The numbers, not the prose, are what stop the mix from lying. Tier 1 is 0
 * because the server sent no position at all; Tier 2 is deliberately short of
 * full because its position is already blurred by
 * `BEARING_BLUR_FRACTION` server-side, and a hard pan onto a blurred bearing
 * would present a guess as a fix.
 */
const PAN_AUTHORITY: Record<ResolutionTier, number> = {
  [ResolutionTier.Silent]: 0,
  [ResolutionTier.Contact]: 0,
  [ResolutionTier.Bearing]: 0.55,
  [ResolutionTier.Classification]: 1,
  [ResolutionTier.Track]: 1,
};

/**
 * Stereo position for a tier and an azimuth.
 *
 * Pure and exported because this is the single rule the whole section exists
 * to protect (§3, "Panning is information"), and a rule that matters that much
 * should be assertable without an AudioContext.
 *
 * cos, not sin: the azimuth is measured from the screen's right — a world
 * bearing turned with the camera (`screenPan.ts`, #1324) — and stereo is the
 * *horizontal* axis of the rendered scene. sin would pan a contact drawn to
 * the right to dead centre — the mix reporting a bearing the player can see is
 * wrong.
 */
export function panFor(tier: ResolutionTier, bearing: number | undefined): number {
  const authority = PAN_AUTHORITY[tier] ?? 0;
  if (authority === 0 || bearing === undefined) return 0;
  return Math.max(-1, Math.min(1, Math.cos(bearing))) * authority;
}

export interface VoiceInputs {
  tier: ResolutionTier;
  /**
   * Azimuth from the listener in radians, measured from the screen's right:
   * atan2(dy, dx) turned with the camera (`screenPan.ts`), or undefined when
   * unearned. Undefined is not "unknown, assume zero" — it is the server
   * having sent no position, and the voice treats it as such.
   */
  bearing?: number;
  /** Range in metres, or undefined when unearned. */
  rangeM?: number;
  /**
   * What the server said this contact *is*, at Tier 3+ only — exactly one of
   * the three, and none of them below that tier.
   *
   * Three fields rather than one identity because this is the wire's own
   * shape, and `identityFor` is the single place it is turned into one
   * (timbre.ts). Reshaping it here would put the mapping in two places.
   */
  faction?: Faction;
  fauna?: FaunaSpecies;
  ordnance?: OrdnanceKind;
  /**
   * Whether it is a creature that has turned on something it heard, at Tier 3+ only.
   * What it is doing and not what it is, so it is told with the families off too.
   */
  roused?: true;
  biome: Biome;
  /**
   * Whether the thermocline is between it and the hull in hand, at Tier 3+ only (§9,
   * "Crossing the layer"). No depth is sent under that tier, and a voice the layer had
   * dulled would tell one.
   */
  across?: true;
  /** 0-1, where 1 is a fresh detection and 0 a fully decayed ghost. */
  freshness: number;
  /**
   * Set only for a contact the server resolved and named as nothing, a mission's
   * fixture: true while it is heard and false between strikes (§3, "Decay").
   * Absent for everything else, which decays.
   */
  struck?: boolean;
  /**
   * Seconds from now that this contact says it is news, on the one tick its
   * voice does (`contactMixer.ts`), and absent on every other.
   */
  breaksInS?: number;
  /** Whether it is struck harder for it: news that is an arrival is, once a tick. */
  accent?: boolean;
  /** Whether it is no longer news. Such a contact stands back (§3, "News"), … */
  known?: boolean;
  /** … unless the player has gone quiet, which brings it forward again (§4). */
  forward?: boolean;
}

/**
 * How loud a contact is, from what the server sent of it: its range, the water
 * it is in, and how long ago it was heard. And from whether it is news.
 *
 * Tier 1 is level-locked: distance attenuation would leak range.
 */
export function levelFor(inputs: Omit<VoiceInputs, 'bearing'>): number {
  const byRange =
    inputs.tier === ResolutionTier.Contact || inputs.rangeM === undefined
      ? 0.55
      : 0.25 + 0.6 / (1 + inputs.rangeM / FALLOFF_REFERENCE_M);
  const stands = inputs.known === true && inputs.forward !== true ? KNOWN_LEVEL : 1;
  // A fixture between strikes is not a sound going stale, it is one that has ended.
  const heard = inputs.struck === false ? 0 : inputs.freshness;
  return byRange * voicingFor(inputs.biome).gain * heard * stands;
}

/**
 * The lock tone — §3's "single short lock tone on acquisition", at `at`.
 *
 * A sound of its own and not a part of the contact's voice. Its brackets close
 * for every track that is acquired and a voice goes to eight contacts, so played
 * through the voice it would be missing from one acquisition in six, and from any
 * whose voice was taken while the tone waited for its echo.
 *
 * Returns the panner it stands in, so it can be moved until it sounds.
 */
export function playLockTone(
  context: AudioContext,
  destination: AudioNode,
  at: number,
  pan: number,
  level: number
): StereoPannerNode {
  const osc = context.createOscillator();
  const gain = context.createGain();
  const panner = context.createStereoPanner();
  panner.pan.value = pan;
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1480, at);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(0.25 * level, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
  osc.connect(gain).connect(panner).connect(destination);
  osc.start(at);
  osc.stop(at + 0.2);
  return panner;
}

/**
 * A live contact voice.
 *
 * Built once per contact and updated in place. Rebuilding it on every tier
 * change would re-trigger the sound, and a contact that got *clearer* must not
 * announce itself as though it were newly heard.
 */
export class ContactVoice {
  private readonly context: AudioContext;
  private readonly out: GainNode;
  private readonly panner: StereoPannerNode;
  private readonly filter: BiquadFilterNode;
  private readonly delay: DelayNode;
  private readonly delayFeedback: GainNode;
  /** The echo tap, out of the graph wherever the water has no second arrival. */
  private readonly echo: Layer;

  private readonly osc: OscillatorNode;
  private readonly oscGain: GainNode;
  private readonly noise: AudioBufferSourceNode | null;
  private readonly noiseGain: GainNode;
  /** What it leaves in its water, which goes round `out` and is told its level (§9). */
  private readonly tail: Tail;

  private tier: ResolutionTier = ResolutionTier.Silent;
  /** The level the oscillator is being held at, which a pulse bumps around. */
  private oscBase: number = DRIVE_LEVEL.THUMP;
  /** Absolute time of the next event this voice owes its mechanism. */
  private nextEventAt = 0;
  /** And of the last it placed. */
  private eventAt = Number.NEGATIVE_INFINITY;
  /**
   * The family the events already on the clock belong to, or null for the
   * thump.
   *
   * Events are committed up to `EVENT_HORIZON_S` ahead, so which family they
   * belong to has to be remembered rather than re-derived: a contact demoted
   * below Tier 3, or reclassified as something else, must not go on sounding
   * the family it had. §3 forbids Tier 2 from carrying class information in
   * its timbre, and a scheduling horizon is not an exemption from it.
   */
  private voicedMechanism: Mechanism | null = null;
  /**
   * Which strike of a reciprocating cycle the next event is — 0 is the loaded
   * stroke (`RECIPROCATING`).
   *
   * Counted along the train rather than read off the clock, as
   * `organisePhase` now is too. Both are driver-independent, which is the
   * property that matters: the train is a function of its own start and of
   * nothing the caller did, so a 5 Hz and a 60 Hz caller walk the same strikes
   * in the same order and get the same phase. What the counter buys over
   * absolute time is that two Consortium contacts are *not* on the same crank
   * — a function of absolute time alone would put every machine in the water
   * in step. That was the open question #742 left on the swarm, and the
   * decision on #731 answered it the same way.
   */
  private strokePhase = 0;

  /**
   * How far through the organise cycle the swarm's next cluster is, 0-1.
   *
   * The swarm's counterpart to `strokePhase`, and per-voice for the same
   * reason: §8's Directorate is "many small things agreeing", one contact's
   * worth of them, so the thing that converges is a *cohort* rather than the
   * ocean. Read off absolute time it was the ocean — every Directorate voice
   * closed and scattered together, whatever it was or where.
   *
   * Walked by each event's own interval rather than counted in events, so the
   * cycle stays `SWARM_ORGANISE_HZ` in wall clock and the 5.3 s its docblock
   * claims survives §3's decay stretch, which lengthens a fading contact's
   * period. That is exactly the rate absolute time gave, so this changes
   * *whose* cycle it is and nothing about how fast it runs.
   */
  private organisePhase = 0;
  private stopped = false;

  /** This voice's own share of everything the voices divide between them, 0-1. */
  private readonly turn: number;
  /** What the waits between its events are drawn from — see `periodAfter`. */
  private readonly draw: () => number;
  /** The thump's fundamental at this tier, Hz. */
  private thumpHz: number = TIER_HZ.CONTACT;
  /** Where the wash rests and how high a thump takes it; equal is no wash. */
  private washRest = 0;
  private washPeak = 0;
  /** What the voice was last aimed at, so an unchanged tick writes nothing over an event. */
  private aimed = '';
  private heard = 0;
  /** What a tail of its is struck at: how loud, and where its low-pass stands, Hz. */
  private rings = 0;
  private topHz = VEIL_FLOOR_HZ;
  /** What the bus is charged for it, of the power it has as news. */
  private costs = 1;
  /** Whether the voice has been told anything yet: until it has, there is nothing to glide from. */
  private placed = false;
  /** When the last thump was placed, and whether a fixture has been let go since (§3, "Decay"). */
  private thumpedAt = Number.NEGATIVE_INFINITY;
  private letGo = false;
  /** Whether it was a creature after something, the last it was told (§3). */
  private roused = false;
  /** Whether the next thump is the one that says the contact is news. */
  private accent = false;
  /** The delay the tap is set to, seconds, and the audio clock it may next be opened at. */
  private delayS = 0;
  private tapOpensAt = 0;

  /**
   * `turn` is every voice's own and the game never passes one. It is a parameter
   * so that two voices can be given the same draws and their trains compared.
   */
  constructor(context: AudioContext, destination: AudioNode, turn = nextShare()) {
    this.context = context;
    this.turn = turn;
    this.draw = lcg(Math.floor(turn * 2 ** 31));

    this.out = context.createGain();
    this.out.gain.value = 0;
    this.panner = context.createStereoPanner();
    this.filter = context.createBiquadFilter();
    this.filter.type = 'lowpass';
    // All aimed on every tick a contact is held, or on every thump it makes.
    for (const param of [this.panner.pan, this.filter.frequency, this.filter.Q]) perBlock(param);

    this.delay = context.createDelay(1);
    this.delayFeedback = context.createGain();
    this.delayFeedback.gain.value = 0;
    this.echo = new Layer(context, this.panner);

    this.osc = context.createOscillator();
    perBlock(this.osc.frequency);
    // A shade off every other voice's pitch, and always the same shade. Voices
    // on one frequency to the cycle do not add up as separate sounds do: five
    // tracks found on consecutive ticks cancelled to 17 dB *under* one of them
    // (#2229). Eight cents is under what an ear calls a different note, and it
    // is the voice's, so it says nothing about the contact.
    //
    // The voice that starts latest, below, is the flattest here, so the two go on
    // parting. The other way round the sharp ones make up their late start, and
    // every voice found on one tick comes exactly into step two seconds in, which
    // is when they thump for the second time.
    this.osc.detune.value = (0.5 - this.turn) * 2 * DETUNE_CENTS;
    this.oscGain = context.createGain();
    this.oscGain.gain.value = 0;
    this.noiseGain = context.createGain();
    this.noiseGain.gain.value = 0;
    this.noise = createNoiseSource(context);

    // source → filter → panner → out → bus, with a parallel delay tap.
    this.osc.connect(this.oscGain).connect(this.filter);
    this.noise?.connect(this.noiseGain).connect(this.filter);
    this.filter.connect(this.panner);
    this.filter.connect(this.delay);
    this.delay.connect(this.delayFeedback).connect(this.delay);
    this.delay.connect(this.echo.level);
    this.panner.connect(this.out).connect(destination);
    this.tail = new Tail(context, destination, turn);

    // At its own point in the cycle, for the same reason: everything a ping
    // finds is built on one tick, and voices that start together stay together
    // for as long as eight cents takes to part them, which is seconds.
    this.osc.start(context.currentTime + this.turn / TIER_HZ.CONTACT);
    if (this.noise !== null) startNoise(this.noise);
  }

  /**
   * What this voice costs the bus, in voices sounding without a break.
   *
   * The crowd rule holds the bus to constant *power* (engine.ts `crowdGain`),
   * and power is what a voice puts out rather than that it exists. A ghost at a
   * tenth of its level costs a hundredth of a fresh contact, and charging it as
   * one turned down the live contact to make room for something inaudible.
   *
   * With one exception. A contact brought forward (`forward`) is not charged for all
   * of it. Charged for the 5 dB, a full bus of thumps, which is the usual one, would
   * take 3 back from every voice on it: going quiet would bring what is known forward
   * by two, and an arrival would come in 3 dB down. So a thump is charged as though it
   * still stood back. It is silent for three quarters of its period, and there is room.
   * A family's voice never stops, so there is not, and it is charged for half
   * (`FORWARD_COST`, #2254). Either way a full bus stands 3 dB over the rule, before
   * a family's own `level`.
   *
   * That level is not charged for at all. Charged less for being turned down, a full
   * bus would be turned back up by as much, and be as loud as it was.
   *
   * Nor is its tail, which at its height is a twentieth of the thump's power.
   */
  get load(): number {
    const duty = this.voicedMechanism !== null ? 1 : this.roused ? ROUSED_DUTY : THUMP.DUTY;
    return duty * this.heard ** 2 * this.costs;
  }

  /**
   * Bring a parameter to a value: on `rampS`, or at once where the voice has
   * only just been built. A new voice has nothing to glide *from* but a node's
   * defaults, so gliding opened every contact with its oscillator falling from
   * 440 Hz to 55 and its position sliding out from dead centre — and took the
   * lock tone down with it, 16 dB under what it is on a contact already heard,
   * on exactly the contacts a ping finds (#2229).
   */
  private aim(param: AudioParam, value: number, now: number, rampS: number): void {
    if (this.placed) param.setTargetAtTime(value, now, rampS);
    else param.setValueAtTime(value, now);
  }

  /** Apply the current state of a contact. Cheap enough to call every tick. */
  update(inputs: VoiceInputs, now: number): void {
    if (this.stopped) return;

    const voicing = voicingFor(inputs.biome);
    const isContactTier = inputs.tier === ResolutionTier.Contact;
    // The family this contact is heard as, or null when it has none to be
    // heard as. Identity and classification are the same event (§8.1), so both
    // halves gate it: below Tier 3 the mix must not carry a family at all, and
    // at Tier 3 a contact the server named as none of the six has no family to
    // carry. Either way the voice keeps the unidentifying thump of the tiers
    // below — a mix with no identity has nothing to say about identity, and
    // saying something anyway was the bug.
    const timbre =
      inputs.tier >= ResolutionTier.Classification ? timbreFor(identityFor(inputs)) : null;

    // A family's events are already on the clock up to `EVENT_HORIZON_S` out,
    // so a change of family has to take back the ones that have not happened
    // yet — otherwise a contact demoted to Tier 2 goes on clicking like a
    // Directorate hull after the server stopped saying it was one, which is
    // the leak §3 closes at the tier and not at the horizon. The window is the
    // horizon less one tick, since the update that demotes it arrives a tick
    // after the one that committed them: 0.1 s at 5 Hz, and every click the
    // swarm can fit in it. Taken before the writes below rather than after, so
    // it cancels the old schedule and never this tick's own.
    const mechanism = timbre?.mechanism ?? null;
    if (mechanism !== this.voicedMechanism) {
      this.oscGain.gain.cancelScheduledValues(now);
      this.tail.takeBack(now);
      if (this.aimed !== '') {
        // A thump is three parameters where a strike is one, so a contact that
        // is classified between two of them takes back all three.
        this.osc.frequency.cancelScheduledValues(now);
        this.noiseGain.gain.cancelScheduledValues(now);
      }
      this.voicedMechanism = mechanism;
      this.nextEventAt = now;
      // The cycle restarts with the train it is counted along, so a contact
      // that becomes a Consortium hull opens on the loaded stroke rather than
      // wherever the last family left the counter. The swarm's cycle resets
      // with it, for the same reason and with the same consequence: a cohort
      // reopens gathered, never half-scattered by a family it was not.
      this.strokePhase = 0;
      this.organisePhase = 0;
    }

    // A creature turning does not wait out the train it was on: at rest its family's
    // next swell can be eight seconds off, and it may be biting in thirteen. Nor does
    // one already roused that is news again, made out better or back from fading (§3).
    // But not each time the flag comes up, which at the edge of hearing is several
    // times a second. The thump below does it for any news. Nothing else takes back a
    // committed swell of a voice that goes on, its family unchanged
    // (docs/invariants.md, 25).
    const roused = inputs.roused === true && inputs.tier >= ResolutionTier.Classification;
    if (timbre !== null && roused && inputs.breaksInS !== undefined) {
      this.oscGain.gain.cancelScheduledValues(now);
      this.tail.takeBack(now);
      this.nextEventAt = now + inputs.breaksInS + this.turn * THUMP.SCATTER_S;
    } else if (roused && !this.roused) {
      // One that let go and took hold again is no news, and its mark comes up all the
      // same (`drawHackles`), so the ear is owed it first (§2), and the chart waits for it. At once then, but never
      // inside the shortest wait it has roused, or a contact flickering at the edge of
      // hearing would be a rattle. Nothing already on the clock is touched.
      const least = periodAfter(timbre, () => 0, 1, true) ?? 0;
      const soon = Math.max(now + this.turn * THUMP.SCATTER_S, this.eventAt + least);
      this.nextEventAt = Math.min(this.nextEventAt, soon);
    }
    this.roused = roused;

    // --- Spatialisation: the rule at the top of this file -------------------
    const pan = panFor(inputs.tier, inputs.bearing);
    this.aim(this.panner.pan, pan, now, 0.12);
    // Tier 1 has no tail: it is the wash's kind of sound, and the wash is Tier 2's (§3).
    this.tail.stand(isContactTier ? null : inputs.biome, pan, now);

    // --- Level -------------------------------------------------------------
    // A refreshed contact snaps back; everything else eases. §3 makes the snap a
    // warning in its own right, so it must be audibly abrupt, and it is only one
    // if a contact that is merely further off than it was does not do it too.
    const heard = inputs.struck === false ? 0 : inputs.freshness;
    const back = heard > this.heard || inputs.breaksInS !== undefined;
    const ramp = back ? REFRESH_SNAP_S : 0.25;
    const level = levelFor(inputs) * (timbre?.level ?? 1);
    this.aim(this.out.gain, level, now, ramp);
    // One that stands back does so twice over in its tail (§9). Tails are what fills the
    // water between thumps, and eight contacts' of them are up for most of a skirmish.
    const standsBack = inputs.known === true && inputs.forward !== true;
    this.rings = level * (standsBack ? KNOWN_LEVEL : 1);
    this.heard = heard;
    const forward = inputs.forward === true && timbre !== null;
    this.costs = inputs.known !== true ? 1 : forward ? FORWARD_COST : KNOWN_LEVEL ** 2;

    // --- Timbre ------------------------------------------------------------
    // Far water is dull water, at the tiers that were sent a range. Tier 1 was
    // not, and a corner that moved would be the range it is not allowed to say.
    const reach =
      isContactTier || inputs.rangeM === undefined ? 1 : 1 / (1 + inputs.rangeM / VEIL_REFERENCE_M);
    // And water with the layer in it is duller yet, at the tiers that were sent a depth: by
    // the factor the layer has in the detection maths, since §9 has the two agree. A gentler
    // one would hide it: at 0.45 a track across the layer is no duller than a contact at
    // Tier 2, and passes for one.
    const across = inputs.across === true && inputs.tier >= ResolutionTier.Classification;
    const layer = across ? THERMOCLINE.ACROSS : 1;
    const corner = voicing.cutoffHz * (VEIL[inputs.tier] ?? 1) * reach * layer;
    this.topHz = Math.max(VEIL_FLOOR_HZ, corner);
    this.aim(this.filter.frequency, this.topHz, now, 0.2);
    this.aim(this.filter.Q, voicing.q, now, 0.2);
    this.tap(voicing, now);

    if (timbre !== null) {
      // Tier 3+ carries the timbre family of whatever the contact is (§8,
      // §8.1). Below that it must not: §3 forbids Tier 2 from "carrying class
      // information in its timbre".
      this.aimed = '';
      this.osc.type = timbre.wave;
      this.aim(this.osc.frequency, timbre.baseHz, now, 0.25);
      this.oscBase = DRIVE_LEVEL.CLASSIFIED;
      this.oscGain.gain.setTargetAtTime(this.oscBase, now, 0.25);
      this.noiseGain.gain.setTargetAtTime(0, now, 0.3);
    } else {
      // Tier 1-2: a low pressure-thump, 40-90 Hz, and nothing that identifies.
      // Voiced through its harmonic series rather than as a bare fundamental,
      // so the band survives a speaker that cannot reproduce 55 Hz — see
      // THUMP_PARTIALS. Assigning `type` is what puts a classified voice back
      // on a basic waveform, so the two branches are each other's undo.
      const thumpHz = isContactTier ? TIER_HZ.CONTACT : TIER_HZ.BEARING;
      const washed = !isContactTier;
      // Aimed when what it is aimed at changes and never again: a thump is
      // already on the clock ahead of this tick, and a write here lands on top
      // of it. Re-aiming every tick is what used to cut each decay short at
      // whichever tick came next, so a thump's shape depended on the caller.
      const aim = `${thumpHz}|${washed}`;
      if (aim !== this.aimed) {
        const first = this.aimed === '';
        this.aimed = aim;
        if (first) {
          const wave = thumpWave(this.context);
          if (wave === null) this.osc.type = 'sine';
          else this.osc.setPeriodicWave(wave);
          this.oscBase = DRIVE_LEVEL.THUMP;
          this.oscGain.gain.setTargetAtTime(this.oscBase, now, 0.25);
          // The scatter is the first thump's alone, so the train that follows
          // is still a function of its own start (§12's scaffold status).
          this.nextEventAt = Math.max(this.nextEventAt, now + this.turn * THUMP.SCATTER_S);
        }
        this.thumpHz = thumpHz;
        // A thump committed at the old tier's pitch gives that pitch up.
        this.osc.frequency.cancelScheduledValues(now);
        this.aim(this.osc.frequency, thumpHz, now, THUMP.SETTLE_S);
        // Tier 1 stays a bare thump, so falling back to it takes the committed
        // half of a wash with it, and the tail: they are a tier it no longer has.
        if (!washed) this.tail.takeBack(now);
        this.washRest = washed ? WASH.REST : 0;
        this.washPeak = washed ? WASH.PEAK : 0;
        this.noiseGain.gain.cancelScheduledValues(now);
        this.noiseGain.gain.setTargetAtTime(this.washRest, now, 0.3);
      }
      this.followStrikes(inputs.struck, now);
      if (inputs.breaksInS !== undefined) {
        this.accent = inputs.accent === true;
        // News does not wait for the train to come round: whatever the voice had
        // on the clock is taken back, and the train starts again from here.
        if (this.placed) this.takeBack(now);
        this.nextEventAt = now + inputs.breaksInS + this.turn * THUMP.SCATTER_S;
      }
    }

    this.tier = inputs.tier;
    if (inputs.struck !== false) this.scheduleEvents(inputs, timbre, now);
    this.placed = true;
  }

  /**
   * Keep a fixture's train to the strikes the server reported — §3, "Decay".
   *
   * Let go, what is on the clock is taken back. Heard again, it thumps there and
   * then: the train's own wait would put the thump anywhere in the next two and a
   * half seconds, and a rhythm said late by a different amount each time is none.
   *
   * But never inside §3's shortest wait. A fixture at the edge of hearing comes and
   * goes several times a second, and struck on each it would be a rattle.
   */
  private followStrikes(struck: boolean | undefined, now: number): void {
    if (struck === false && !this.letGo) {
      const owed = this.thumpedAt > now;
      this.nextEventAt = owed ? this.thumpedAt : this.thumpedAt + THUMP_WAIT.LEAST_S;
      if (this.placed) this.takeBack(now);
    } else if (struck !== false && this.letGo) {
      this.nextEventAt = Math.max(this.nextEventAt, now + this.turn * THUMP.SCATTER_S);
    }
    this.letGo = struck === false;
  }

  /** Unmake any thump still to come, and let one already sounding die from where it is. */
  private takeBack(now: number): void {
    for (const [param, rest, tau] of [
      [this.oscGain.gain, this.oscBase, THUMP.DECAY_S],
      [this.osc.frequency, this.thumpHz, THUMP.SETTLE_S],
      [this.noiseGain.gain, this.washRest, WASH.DECAY_S],
    ] as const) {
      param.cancelScheduledValues(now);
      param.setTargetAtTime(rest, now, tau);
    }
    this.tail.takeBack(now);
  }

  /**
   * The biome's second arrival (§9), set without being heard to be set.
   *
   * A delay line whose length glides plays what is in it at another speed, so a
   * contact crossing a trench wall used to throw off a copy of itself bent to
   * nearly twice its pitch: a phantom, which is the one thing `biome.ts` says
   * this tap may never make. So the tap is closed, the line is set while
   * nothing is coming out of it, and it opens again.
   *
   * And not before it holds only what it has just been given. A line out of the
   * graph is not running, so it keeps what was in it when it was parted: opened
   * at once, it played back a thump from the last time the contact was in here.
   * It gets its own length *and* the close, because it starts running on the audio
   * thread some milliseconds after this one says so.
   */
  private tap(voicing: BiomeVoicing, now: number): void {
    const open = voicing.delayS > 0 ? TAP.LEVEL : 0;
    if (!this.placed) {
      this.delayS = voicing.delayS;
      this.delay.delayTime.setValueAtTime(voicing.delayS, now);
      this.delayFeedback.gain.setValueAtTime(voicing.delayFeedback, now);
      this.echo.aim(open, now, 0);
      return;
    }
    if (voicing.delayS === this.delayS) return;
    this.delayS = voicing.delayS;
    const stale = this.echo.rendered ? 0 : voicing.delayS;
    const set = Math.max(now, this.tapOpensAt) + TAP.CLOSE_S * 5 + stale;
    this.tapOpensAt = set;
    this.echo.level.gain.cancelScheduledValues(now);
    this.echo.aim(0, now, TAP.CLOSE_S);
    this.delayFeedback.gain.setTargetAtTime(0, now, TAP.CLOSE_S);
    if (voicing.delayS <= 0) return;
    this.delay.delayTime.setValueAtTime(voicing.delayS, set);
    this.delayFeedback.gain.setTargetAtTime(voicing.delayFeedback, set, TAP.CLOSE_S);
    this.echo.aim(open, set, TAP.CLOSE_S);
  }

  /**
   * Place every event this voice owes between the caller's clock and the
   * horizon.
   *
   * The loop walks the *event train* rather than the caller's ticks, which is
   * the whole of `EVENT_HORIZON_S`'s argument: an event's time is a function
   * of the event before it and the voice's own draw, and of nothing whatever
   * the caller did. A decaying
   * contact's period lengthens as it goes, so a fading return audibly *slows*
   * rather than merely thinning (§3).
   */
  private scheduleEvents(inputs: VoiceInputs, timbre: ContactTimbre | null, now: number): void {
    // A voice that has never scheduled, or one whose clock jumped forward —
    // §12 suspends the context on tab blur and holds state, so `now` can
    // return minutes later — starts its train where the caller is rather than
    // replaying the whole gap into the graph in one go.
    if (this.nextEventAt < now) this.nextEventAt = now;

    const stretch = 1 + (1 - inputs.freshness) * DECAY_PERIOD_STRETCH;
    const horizon = now + EVENT_HORIZON_S;

    while (this.nextEventAt < horizon) {
      const at = this.nextEventAt;
      const period = periodAfter(timbre, this.draw, inputs.freshness, this.roused);
      if (period === null) {
        // An eventless mechanism has no pulse at all, so emit nothing and
        // carry the train forward — the bump is a *re-trigger*, and "keep it
        // sounding without re-triggering" is what this branch always meant to
        // say. Emitting one here gave the Knights' drone, and every
        // no-faction contact with it, a 1.5000 s period with zero variation,
        // which is the beat §8 reserves to the Consortium. The oscillator is
        // already running at its own level; an eventless voice stays audible
        // with no amplitude event at all.
        this.nextEventAt = at + 1.5 * stretch;
        continue;
      }
      // The interval is the event's own wait, decay included, and the swarm's
      // cycle is walked by it — see `organisePhase`.
      const interval = period * stretch;
      this.emit(timbre, at, period, interval);
      this.eventAt = at;
      this.nextEventAt = at + interval;
    }
  }

  /**
   * One event of a mechanism.
   *
   * Three of the six families have one body and it hits once. The swarm is
   * "many small things", so its event is a cluster of `SWARM_LAYERS` clicks
   * whose spacing breathes: fully spread they are evenly spaced and the train
   * runs at three times the family rate, and closed they land together as one
   * harder click at the family rate. Which is §8's "clicks that phase into
   * unison as cohorts converge", carried in *when they land* — a level alone
   * would be a tremolo, and a tremolo on a continuous tone is what #731
   * reports hearing.
   *
   * The Consortium is the other compound family, and it is compound in the
   * other direction: its strikes land where they always did and alternate
   * between the loaded stroke and the return (`RECIPROCATING`). Nothing about
   * *when* changes — even spacing is the choice `RECIPROCATING` argues, not
   * the only one §8.1 admits — so the cycle is in what each strike is.
   */
  private emit(timbre: ContactTimbre | null, at: number, period: number, interval: number): void {
    const struck = timbre === null && this.accent ? DRIVE_LEVEL.NEWS : 1;
    this.tail.strike(at, this.rings * struck * tailOf(timbre, this.roused), this.topHz);
    if (timbre !== null && timbre.mechanism === 'reciprocating') {
      const stroke = this.strokePhase;
      this.strokePhase = (stroke + 1) % RECIPROCATING.STROKES;
      // The stroke rings at the full drive-signature bump; the return lifts a
      // share of it and is over in a knock (`RECIPROCATING`).
      const lift = stroke === 0 ? 1 : RECIPROCATING.RETURN_LIFT;
      const shape = stroke === 0 ? ENVELOPE.BREATH : ENVELOPE.TICK;
      this.strike(at, this.oscBase * (1 + (DRIVE_LEVEL.BUMP - 1) * lift), shape);
      return;
    }
    if (timbre !== null && timbre.mechanism === 'swarm') {
      const phase = this.organisePhase;
      // Read then advanced, as the reciprocating cycle's counter is: this
      // cluster lands on the phase the last one left, and the next one gets
      // its own event's worth of the cycle.
      this.organisePhase = (phase + interval * SWARM_ORGANISE_HZ) % 1;
      const spread = swarmSpread(period, phase);
      // 0 while the cluster is fully scattered, 1 as it closes — the same
      // number the spacing is made of, so the level cannot drift out of step
      // with what the player is actually hearing converge.
      const closed = 1 - (spread * SWARM_LAYERS) / period;
      const strength = SWARM_SCATTER_FLOOR + (1 - SWARM_SCATTER_FLOOR) * closed;
      const peak = this.oscBase * (1 + (DRIVE_LEVEL.BUMP - 1) * strength);
      for (let layer = 0; layer < SWARM_LAYERS; layer++) {
        this.strike(at + layer * spread, peak, ENVELOPE.TICK);
      }
      return;
    }
    if (timbre === null) {
      this.thump(at);
      return;
    }
    this.strike(at, this.oscBase * DRIVE_LEVEL.BUMP, ENVELOPE.BREATH);
  }

  /**
   * One thump, and the water it moves — §3's Tier-1 and Tier-2 rows.
   *
   * Aimed at the voice's own levels like `strike`, and for its reason, but eased
   * up to rather than stepped: a step is a click, and a click is a mechanism.
   * It rises from wherever the level is and not from an anchor under it, because
   * news can land on a thump still sounding, and pinning that one to its floor
   * first was a step too. All of it is parameters on nodes the voice already
   * holds, so a thump builds nothing.
   */
  private thump(at: number): void {
    const level = this.oscGain.gain;
    const peak = DRIVE_LEVEL.THUMP_PEAK * (this.accent ? DRIVE_LEVEL.NEWS : 1);
    this.accent = false;
    this.thumpedAt = at;
    level.setTargetAtTime(peak, at, THUMP.RISE_S / 2);
    level.setTargetAtTime(this.oscBase, at + THUMP.RISE_S + THUMP.HOLD_S, THUMP.DECAY_S);
    this.osc.frequency.setValueAtTime(this.thumpHz * THUMP.SHARP, at);
    this.osc.frequency.setTargetAtTime(this.thumpHz, at, THUMP.SETTLE_S);
    if (this.washPeak > this.washRest) {
      this.noiseGain.gain.setTargetAtTime(this.washPeak, at, WASH.RISE_S);
      this.noiseGain.gain.setTargetAtTime(this.washRest, at + WASH.HOLD_S, WASH.DECAY_S);
    }
  }

  /**
   * A short amplitude event on the oscillator rather than a new source: it
   * reads as the same thing breathing, which is what a drive signature is, and
   * it keeps §12's budget a question of what a tick *builds* — a mechanism
   * with twenty-seven clicks a second could not afford a node each.
   *
   * Both ends of it are anchored to the voice's *own* level, never to whatever
   * the parameter happens to read. Reading it back was two bugs at once,
   * because a `cancelScheduledValues` in the same breath cancels the ramp
   * `update` scheduled at that instant, so the read never saw the level the
   * voice was being set to — only the level it was leaving. A contact already
   * at Tier 3+ on its first frame therefore read 0, bumped to 0, settled at 0,
   * and its drive signature never sounded at all; and a contact promoted while
   * sounding read its previous bump's tail and settled back onto that, so
   * every pulse started higher than the last: a ratchet with no ceiling,
   * measured at 260x the voice's own level after eight seconds of being
   * tracked, and worst on the swarm, whose events are the closest together.
   */
  private strike(at: number, peak: number, shape: (typeof ENVELOPE)[keyof typeof ENVELOPE]): void {
    this.oscGain.gain.setValueAtTime(peak, at);
    this.oscGain.gain.setTargetAtTime(this.oscBase, at + shape.holdS, shape.decayS);
  }

  get currentTier(): ResolutionTier {
    return this.tier;
  }

  /** Fade out and release the nodes. */
  stop(now: number): void {
    if (this.stopped) return;
    this.stopped = true;
    // The mechanism's committed events go with it. A voice is scheduled up to
    // `EVENT_HORIZON_S` ahead, so a contact that stops — expired, or stolen
    // for a higher tier (§12's stealing policy) — otherwise leaves a horizon
    // of its family's clicks standing on the graph, audible *under* the fade
    // below rather than silenced by it. Measured at three swarm clicks, the
    // last 96 ms past the stop, before this line existed.
    this.oscGain.gain.cancelScheduledValues(now);
    this.noiseGain.gain.cancelScheduledValues(now);
    this.out.gain.cancelScheduledValues(now);
    this.out.gain.setTargetAtTime(0, now, 0.12);
    this.heard = 0;
    const end = now + 0.6;
    this.tail.stop(now, end);
    // A stopped voice has to leave the graph and not only fall silent in it:
    // the delay feeds itself, and a loop still wired to the bus is still
    // rendered, block after block, for a contact that is gone.
    this.osc.addEventListener('ended', () => this.release());
    try {
      this.osc.stop(end);
      this.noise?.stop(end);
    } catch {
      // Already stopped; nothing to do.
    }
  }

  private release(): void {
    for (const node of [
      this.osc,
      this.oscGain,
      this.noise,
      this.noiseGain,
      this.filter,
      this.delay,
      this.delayFeedback,
      this.echo.level,
      this.panner,
      this.out,
    ]) {
      node?.disconnect();
    }
    this.tail.release();
  }
}
