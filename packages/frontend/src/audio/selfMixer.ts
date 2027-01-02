/**
 * Your own force, reduced to what the mix needs — docs/audio-direction.md §4, §5.
 *
 * The counterpart to `contactMixer`: that one turns what you know about others
 * into sound, this one turns what is true of *you* into sound. Same shape and
 * same reason — the decisions are pure, so they are testable, and the Web
 * Audio calls are injected.
 *
 * Every discrete cue here comes from a server-sent `SelfEvent` or, for the Sounder's call
 * and the player's own bells, a field of the snapshot's own, but for the
 * vent's, the storm's, an own bang and the layer, and none is a guess. §5 makes exposure "the
 * loudest event in the game", and the cost of firing that on a guess is a player who
 * learns to distrust the loudest thing they hear — which would undo the mix as an
 * information channel far more thoroughly than having no cue at all. Those four are
 * worked out from what the server sent whole (§12): a ring and hulls (`ventWatch.ts`),
 * the piece's own signature (`ownBlast.ts`), and a hull's own depth (`layerWatch.ts`).
 */

import {
  ACTIVE_SONAR,
  PERSISTENCE,
  SILENT_RUNNING,
  SIM,
  SelfEventKind,
  UNIT_STATS,
  type SelfEvent,
  type ToneInterval,
} from '@echoes/shared';
import { BELL_S, strokesFor, type BellHeard, type BellsHeard, type Stroke } from './bells.ts';
import { BANG_GAP_S, BANG_S, type BangHeard } from './chargeBang.ts';
import { CROSSING_S } from './crossing.ts';
import {
  BURST_S,
  STIR_NEWS_S,
  burstLevelFor,
  stirMixFor,
  type BurstHeard,
  type StirInput,
  type StirMix,
} from './eruption.ts';
import { lcg } from './menuBed.ts';
import { LOSS_S, PING_RETURN_WINDOW_S } from './selfVoice.ts';
import {
  SELF_BANDS,
  SILENT_MIX,
  SOUR_BITE_S,
  bandFor,
  isQuiet,
  selfMixFor,
  sourMixFor,
  underTone,
  type SelfMix,
  type SourMix,
} from './selfNoise.ts';
import { duckFor, louderRung, type BusRung } from './precedence.ts';
import { SOUNDER_CALL_S } from './sounderCall.ts';
import { STORM_NEWS_S, stormMixFor, type StormMix } from './storm.ts';
import {
  REPLY_LAG_S,
  REPLY_S,
  toneGainFor,
  type ToneHeard,
  type ToneName,
  type ToneStop,
} from './tone.ts';
import { screenBearing, type ScreenRight } from './screenPan.ts';

/**
 * How long one engagement lasts, in simulation ticks — the same window the
 * renderer applies to its log rows (docs/ui-ux.md §5).
 */
const UNDER_FIRE_REARM_TICKS = PERSISTENCE.UNDER_FIRE_REARM_S * SIM.TICK_HZ;

/**
 * The least time between two sounds of the player's own guns, seconds — §5,
 * "Your guns". TUNABLE.
 *
 * Every hull with a gun fires every 1.5 to 6 s, so a dozen of them raise a shot
 * on most Echo ticks, and a sound for each would be a drum roll on the bus that
 * carries the exposure strike. Shots inside the gap are not lost: they add to
 * the weight of the next one, so a broadside is heavier than a gun.
 */
export const OWN_GUNS_GAP_S = 0.45;

/**
 * How far past its snapshot a sound of the player's guns may stray, or a bang that
 * follows another, seconds. TUNABLE.
 *
 * Snapshots come five a second and the gap above lets one in three of them
 * sound, so a fight with a shot on most of them was a pulse at 0.6 s to the
 * millisecond, held for half a minute at a time. A field of mines was one at 0.4 s.
 * An exact beat is what the Consortium's machines are known by (§8). The shots
 * happened somewhere inside the snapshot anyway.
 */
const STRAY_S = 0.15;

/**
 * Seconds for the water to come back once nothing is holding it down, and to
 * get out of the way when something is (§13).
 *
 * Unequal on purpose. A contact arriving has to be heard, so the water goes at
 * once; the last one fading is not news, and a sea that rushed back in the
 * instant it went would say that it was. §4's own ramp is neither of these and
 * stays the doc's 600 ms.
 */
const WATER_RAMP_S = { AWAY: 0.1, BACK: 1.2, OWN_NOISE: 0.2 } as const;

/**
 * When a return lands, seconds after the ping — §5, "over the following 3 s".
 *
 * On the range and on nothing else: how long an echo takes *is* how far off it
 * is, which is the one thing about sonar everybody knows. It used to be spread
 * against the furthest thing the ping had found, so a lone contact came back at
 * three seconds whether it was at 850 m or at 50 (#2229). The first of them
 * waits for the loud half of the sweep to be over, or it is not heard.
 */
const RETURN_LEAD_S = 0.6;
export function returnDelayS(rangeM: number): number {
  const reach = Math.min(1, Math.max(0, rangeM / ACTIVE_SONAR.REVEAL_RADIUS_M));
  return RETURN_LEAD_S + reach * (PING_RETURN_WINDOW_S - RETURN_LEAD_S);
}

/** How long the water stays open after a hull goes quiet while others are not, seconds — §4. TUNABLE. */
const HUSH_S = 3;

/**
 * How long a force in a quiet posture has to have *been* quiet before it is mixed
 * as silent, seconds — §4.
 *
 * Derived: what the slowest gun in the roster leaves quiet between two shots, and
 * half a second for a snapshot that comes late. Stopped hulls may fire, and each
 * shot is loud for two seconds. Without the wait a gunfight would swap the plant for
 * the sea and back with every one of them, and with three seconds of it a Bulwark,
 * which takes six to reload, still would.
 */
const LULL_S =
  Math.max(...Object.values(UNIT_STATS).map((unit) => unit.attackCooldownS)) -
  SILENT_RUNNING.BREAK_SILENCE_DURATION_S +
  0.5;

/**
 * How long a band is held after the fleet has dropped out of it, seconds — §4.
 * TUNABLE.
 *
 * SIG is a maximum over a fleet that starts, stops and fires, so it stands on a
 * band's edge as often as inside one: in counted matches one stay in nine was
 * over within a second, and a pair of hulls at 40 and 45 changed the plant, the
 * water and the score five times a second (#2229). Louder is heard at once. What
 * waits is the letting go, which is how a machine stops.
 */
const BAND_HOLD_S = 1.5;

/**
 * How fast the plant is let go of inside a band, SIG a second — §4. TUNABLE.
 *
 * The bands that are climbed into (`selfNoise.ts`, `grown`) go up with the SIG, and
 * a gun is twenty or so of it for two seconds. Followed down as fast as up, every shot
 * of a fleet that idles in full plant would lift the whole mix by nearly 4 dB and let
 * it drop again. A band that is dropped into is entered at its top and settles from
 * there, so a fight that ends in machinery or full plant winds down. One that ends
 * below them has nothing to settle through, and goes in one step once the hold is up.
 */
const SETTLES_SIG_S = 3;

/**
 * How long after one of these another is still the same thing happening, seconds.
 * TUNABLE. An ambush does not all fall on one tick: hulls that have to close
 * first break silence one or two to a snapshot, and eight of them in a row was a
 * run of slams that never let go. As long as the first is still ringing.
 */
const SAME_EVENT_S: Partial<Record<Cue, number>> = {
  [SelfEventKind.BreakSilence]: 1.5,
  [SelfEventKind.SourBleed]: 1.5,
  [SelfEventKind.Lost]: LOSS_S,
};

/**
 * How long the rest of the mix stands back for an exposure strike, seconds — §5.
 *
 * The strike and not its tail, which the mix comes back up through. Held down for
 * all two seconds of it, there was nothing in the second of them: the mix stood
 * 6 dB under what it had been, empty, in the moment a player most needs to hear
 * what is near them (#2229).
 */
const STRUCK_S = 1;

/**
 * How far ahead of the snapshot a stroke of the bells is placed, seconds. A toll goes on for
 * seconds after the snapshot that told of it, and what is not yet placed can be dropped
 * when the picture stops, and moved when the camera does. What is placed is neither, so a
 * stroke just after the camera moves can still be where it was.
 */
const TOLL_HORIZON_S = 0.3;

/** An enemy who goes on pinging: how soon the next is no news, and how hard it strikes — §5. TUNABLE. */
const STILL_PINGING = { WITHIN_S: 45, LEVEL: 0.5 } as const;

/** What `once` counts: an event's kind, and apart from it the ping nobody ordered. */
type Cue = SelfEventKind | 'routine ping';

/** One echo coming back from the player's own ping. */
export interface PingReturn {
  /** Range from the pinging hull, metres — this is what orders the returns. */
  rangeM: number;
  /** Stereo position, already resolved by the renderer. */
  pan: number;
  /** The contact it came off, so its lock tone can wait for it. */
  contactId?: number;
}

/** A server-sent event, with what the player's own chart adds to it. */
export interface HeardEvent extends SelfEvent {
  /**
   * `Exposed` only: the contact whose ping it was, where the chart can say — the
   * renderer's `pingerOf`.
   */
  contactId?: number;
}

export interface SelfAudioFrame {
  tick: number;
  /**
   * Loudest SIG across the player's own **units**.
   *
   * Units and not structures, as the HUD's `peakSig` is too since #623: §4's bed
   * is the noise around the player's ears, and their ears are their fleet.
   * Folding in a base six kilometres away would pin the bed at "full plant" for
   * the whole match and make the entire scale — including Silent Running's
   * inversion — inaudible.
   */
  fleetSig: number;
  /** The tone a hull of the player's is holding, the loudest of several — §4, "A held tone". */
  tone?: ToneHeard;
  /**
   * The loudest SIG of the hulls whose SIG is no tone's, for the plant to be heard at, where
   * that is not `fleetSig`. That is every hull's, and what the water and the score go by.
   */
  plantSig?: number;
  /**
   * True when the player's whole mobile force is running silent, or has its
   * drives cut.
   *
   * All of it, not some: §4's inversion is the sales pitch for the mechanic,
   * and it should fire when the player has actually made the commitment, not
   * when one scout of twelve happens to be quiet. The posture and nothing more:
   * whether they are quiet in it is `isQuiet`'s question.
   */
  silentRunning: boolean;
  /**
   * Whether a hull that was under way has gone quiet on this snapshot, to an
   * order: in a quiet posture, and quiet in it.
   *
   * §4 promises the inversion to "the first time a player toggles it", and the
   * whole force running silent is a thing that never once happened in 80,000
   * counted ticks of skirmish: something is always harvesting (#2229). The
   * steady state keeps its rule, because the bed has to agree with the SIG on
   * the HUD. What answers the toggle is a swell, and it answers every one.
   */
  quieted?: boolean;
  /**
   * Worst sour exposure in the fleet, in seconds accrued — §4, "The Lid".
   *
   * Worst and not a sum, for the same reason `fleetSig` is a peak: the
   * question the texture answers is "is my force in the sour", and twelve
   * stacked textures would be mud. Straight off the server's `OwnUnit.sourS`,
   * so the sound and the card count the same grace down.
   */
  sourS: number;
  /**
   * The vent working up under a hull of the player's, while one is over it — §4,
   * "An eruption". Read off the snapshot by `ventWatch.ts`, phase and all.
   */
  vent?: StirInput;
  /** The storm gathering or standing on a hull of the player's — §4, "A storm". */
  storm?: StirInput;
  /** Vents that went off on this snapshot, and could be heard to. */
  bursts?: BurstHeard[];
  /** Own mines and depth charges that went off on it — §4, "Your own charge going off". */
  bangs?: BangHeard[];
  /** The bells of the player's own rows that rang on it — §4, "The bells of a convocation". */
  bells?: BellsHeard;
  /**
   * Where the bells that rang last are heard now, in the same order. A toll goes on for
   * seconds, and the player looks round while it does (§3). Never a ring of itself.
   */
  tolling?: BellHeard[];
  /** The hull in hand crossed the thermocline on it — §9, "Crossing the layer". */
  crossed?: boolean;
  /** Server-sent events about the player's own force, this tick. */
  events: HeardEvent[];
  /** Echoes from the player's own ping, if one is resolving. */
  returns: PingReturn[];
  /** The Sounder has answered, on this snapshot and for this player — §5. */
  sounderCall?: boolean;
  /**
   * The conn camera's turn, radians anticlockwise from north (`screenPan.ts`
   * says which way), so an event's world bearing pans on the screen's axis
   * (#1324).
   */
  yawRad: number;
  right?: ScreenRight;
}

/** The Web Audio side, injected so the decisions above can be tested alone. */
export interface SelfSink {
  bed(mix: SelfMix, now: number): void;
  /** Bring the world bus to this linear gain, on this time constant. */
  world(gain: number, now: number, rampS: number): void;
  transmit(at: number): void;
  /** A picket's sonar set going round on its cadence — §5. */
  routinePing(at: number): void;
  /**
   * One return: `near` is 1 at the pinging hull and 0 at the reveal radius, and
   * `contactId` is what it came off, so it can be moved with it until it lands.
   */
  ret(at: number, pan: number, near: number, contactId?: number): void;
  /** The player's own guns, `guns` of them since the last time — §5, "Your guns". */
  ownGuns(at: number, guns: number): void;
  /** Lit. `level` is 1, or less for an enemy who has only just done it before. */
  exposure(at: number, pan: number, level: number): void;
  breakSilence(at: number): void;
  /** A blow on your own plating — docs/ui-ux.md §5, once per engagement. */
  underFire(at: number): void;
  /** A hull or a building of the player's is gone — §4, "A loss". */
  loss(at: number): void;
  /**
   * A chore in the interface's voice, on the ui bus — the idle notice. `lift` is
   * how far to raise it over the plant it has to be heard through.
   */
  notice(at: number, lift: number): void;
  /** The Sounder's answering call — §5. No pan and no level: there is none to give. */
  sounderCall(at: number): void;
  /** The Lid's continuous texture — §4, "The Lid". State, never news. */
  sour(mix: SourMix, now: number): void;
  /** The bite: sour grace running out. The Lid's one transient while the hull lives. */
  sourBite(at: number): void;
  /** A vent working up under a hull — §4, "An eruption". State, but for the first of it. */
  stir(mix: StirMix, pan: number, news: boolean, now: number): void;
  /** A storm on a hull — §4, "A storm". State, but for the first of it and its setting in. */
  storm(mix: StormMix, pan: number, news: boolean, now: number): void;
  /** A mine or a depth charge of the player's going off — §4. */
  bang(at: number, bang: BangHeard): void;
  /** One stroke of one bell of the player's own — §4. */
  bell(at: number, bell: BellHeard, stroke: Pick<Stroke, 'level' | 'cents'>): void;
  /**
   * The tone a hull is holding at this linear gain, and how the one heard until now stopped, if
   * it did — §4, "A held tone". `interval` is which one it is, where its mission says.
   */
  tone(gain: number, stop: ToneStop, now: number, interval?: ToneInterval): void;
  /** The crystal answering one that was held to its end, in the interval it was — §4. */
  reply(at: number, interval?: ToneInterval): void;
  /** The hull in hand going through the thermocline — §9. The same either way. */
  crossing(at: number): void;
  /** A vent going off, struck as hard as `level`. */
  eruption(at: number, burst: BurstHeard, level: number): void;
}

/**
 * A SIG as the mix follows it: up at once, held a while in a band it has dropped out of,
 * and settling inside one (`BAND_HOLD_S`, `SETTLES_SIG_S`).
 */
class FollowedSig {
  sig = 0;
  private at = 0;

  follow(sig: number, now: number): number {
    const { maxSig } = bandFor(sig);
    if (maxSig >= bandFor(this.sig).maxSig || now >= this.at + BAND_HOLD_S) {
      const settling = this.sig - SETTLES_SIG_S * (now - this.at);
      this.sig = Math.max(sig, Math.min(maxSig, settling));
      this.at = now;
    }
    return this.sig;
  }
}

export class SelfMixer {
  /** Events already played, so a resend cannot double-fire a one-shot. */
  private readonly played = new Set<string>();
  private lastTick = -1;
  /**
   * The server tick each hull was last hit on, for the engagement window
   * (docs/ui-ux.md §5).
   *
   * Ticks rather than either local clock, and that is the whole point: the
   * renderer measures the same window for its log rows, and the two must
   * agree about what one engagement is. `AudioContext.currentTime` stops
   * while a tab is hidden and `performance.now` does not, so a mixer keyed to
   * the audio clock would fall behind the log by exactly the time the player
   * spent looking elsewhere. The tick is the one clock both halves are handed.
   */
  private readonly underFireTick = new Map<number, number>();
  /** The tick each kind of cue last sounded on — see `once`. */
  private readonly soundedOn = new Map<Cue, number>();
  /** The SIG the mix is following, which lags the fleet's on the way down. */
  private readonly fleet = new FollowedSig();
  /** The same for the plant, which parts from it only while a hull holds a tone (§4). */
  private readonly plantOf = new FollowedSig();
  /** When the crystal answers, and in which interval, while it is still to be placed. */
  private answer: { at: number; interval?: ToneInterval } | null = null;
  /** The name that is being heard, where the tone is one. */
  private name: ToneName | undefined;
  /** Whether the force is being mixed as silent, and when it may next be. */
  private silent = false;
  private loudUntil = 0;
  /** Audio-clock time the water stops being held open for a hull gone silent. */
  private hushUntil = 0;
  /** How loud the plant is against a hull at rest, for the notice to ride over. */
  private plant = 1;
  /** Whether this tick's events carry an exposure bearing (#1290). */
  private tickHasBearing = false;
  /** The tick an unpanned exposure strike last sounded on. */
  private bareStrikeTick = -1;
  /** The tick each contact last lit the player on — see `again`. */
  private readonly litBy = new Map<number, number>();
  /** §4's world-bus figure from the last frame, for `applyChain` to multiply. */
  private worldGain = 1;
  /** What `applyChain` last wrote, in its two halves, and the ramp it chose. */
  private written = { own: 1, chain: 1, rampS: WATER_RAMP_S.OWN_NOISE as number };
  /** Own guns fired and not yet heard, when they were last heard, and how far each strays. */
  private shots = 0;
  private lastGunsAt = Number.NEGATIVE_INFINITY;
  private lastBangAt = Number.NEGATIVE_INFINITY;
  /** The nearest bang that has gone off since the last one sounded. */
  private owed: BangHeard | null = null;
  /** The strokes of the bells still to be placed, in order, and the tick they rang on. */
  private tolls: (Stroke & { at: number; bell: BellHeard; row: number })[] = [];
  private rangOn = -1;
  private lastCrossingAt = Number.NEGATIVE_INFINITY;
  private readonly stray = lcg(1511);
  /** The camera's turn on the frame being voiced: `SelfAudioFrame.yawRad`. */
  private yawRad: number | ScreenRight = 0;

  constructor(private readonly sink: SelfSink) {}

  /**
   * Audio-clock time each claim this mixer has on the chain runs out: its own bus's
   * two, and the Sounder's on the world's rung (§13).
   *
   * Each and not the loudest one's: a ping sent while a strike is still ringing
   * goes on for three seconds after it, and with one claim between them the ping
   * was dropped, so its last echoes came back into a plant at full level.
   */
  private readonly claims = { 'self-exposure': 0, self: 0, world: 0 };
  /**
   * Every cue this mixer has actually played, by name, and how many times.
   *
   * A cue is transient by design, so "is it working" is not a question a
   * snapshot of current state can answer — by the time anything looks, the
   * door has finished slamming. This is the durable record, and it is what
   * the headless harness reads.
   */
  private readonly fired = new Map<string, number>();

  get firedCounts(): Record<string, number> {
    return Object.fromEntries(this.fired);
  }

  private count(cue: string): void {
    this.fired.set(cue, (this.fired.get(cue) ?? 0) + 1);
  }

  /**
   * What of this mixer's is sounding loudest at `now`, for the precedence chain.
   *
   * Exposed so the engine can duck the rungs below it without this module
   * having to know what a GainNode is.
   */
  rungAt(now: number): BusRung | null {
    if (now < this.claims['self-exposure']) return 'self-exposure';
    if (now < this.claims.self) return 'self';
    return now < this.claims.world ? 'world' : null;
  }

  /** The SIG the fleet is heard at (`BAND_HOLD_S`), for the score to follow the same one. */
  get heardSig(): number {
    return this.fleet.sig;
  }

  /** Whether the plant is heard as silent (`isQuiet`), and the score with it. */
  get heardSilent(): boolean {
    return this.silent;
  }

  /** Whether the water is open: to a force gone silent, or for a hull that has just gone quiet. */
  isOpen(now: number): boolean {
    return this.silent || now < this.hushUntil;
  }

  update(frame: SelfAudioFrame, now: number): void {
    this.fleet.follow(frame.fleetSig, now);
    if (frame.quieted === true) this.hushUntil = now + HUSH_S;
    const quiet = isQuiet(frame.silentRunning, frame.fleetSig);
    if (frame.silentRunning && !quiet) this.loudUntil = now + LULL_S;
    // The wait is for guns, and a hull that has just gone quiet to order is no
    // gun. Kept waiting, the swell its order was answered with ran out first, and
    // the sea opened, shut and opened again.
    else if (now < this.hushUntil) this.loudUntil = now;
    this.silent = quiet && now >= this.loudUntil;
    const mix = selfMixFor(this.fleet.sig, this.silent);
    const plant = selfMixFor(
      this.plantOf.follow(frame.plantSig ?? frame.fleetSig, now),
      this.silent
    );
    this.sink.bed(frame.tone === undefined ? plant : underTone(plant), now);
    this.tone(frame, now);
    this.sink.sour(sourMixFor(frame.sourS), now);

    this.tickHasBearing = frame.events.some(
      (event) => event.kind === SelfEventKind.Exposed && event.bearing !== undefined
    );
    this.yawRad = frame.right ?? frame.yawRad;
    this.plant = mix.selfGain / SELF_BANDS[0]!.selfGain;
    for (const event of frame.events) {
      // Keyed by tick as well as unit: the same unit breaking silence twice in
      // one match is two events, but one event redelivered is not two. And by
      // bearing: two pings can light one hull on one tick, one leaving it bare
      // and one giving it that ping's bearing, and the bare one must not
      // swallow the bearing's strike (#1290).
      const key = `${frame.tick}:${event.kind}:${event.unitId}:${event.bearing ?? ''}`;
      if (this.played.has(key)) continue;
      this.played.add(key);
      // Counted only when a cue actually sounded: a Damaged event folded into
      // a running engagement is delivered but not played, and the harness
      // reads this counter to ask "did it sound".
      if (this.voice(event, now, frame.tick)) this.count(SelfEventKind[event.kind]!);
    }

    // One while it sounds, as with every cue: a second Sounder on the heels of the
    // first adds nothing the player can act on, and the log has both.
    if (frame.sounderCall === true && now >= this.claims.world) {
      this.sink.sounderCall(now);
      this.raise('world', now, SOUNDER_CALL_S);
      this.count('SounderCall');
    }

    if (this.shots > 0 && now - this.lastGunsAt >= OWN_GUNS_GAP_S) {
      this.lastGunsAt = now + this.stray() * STRAY_S;
      this.sink.ownGuns(this.lastGunsAt, this.shots);
      this.shots = 0;
    }

    // How deaf your own noise has made you (§4). Held rather than written,
    // because the world bus carries a second, independent claim — the
    // precedence chain (§2) — and the two multiply: a player at SIG 80 who is
    // also being lit should hear the world at the product of both, not at
    // whichever rule ran last. `applyChain` is where they meet, and the
    // engine calls it every tick.
    this.worldGain =
      now < this.hushUntil
        ? Math.min(SILENT_MIX.WORLD_GAIN, mix.worldGain * SILENT_MIX.WORLD_GAIN)
        : mix.worldGain;
    // After the water, because how loud somebody else's vent goes off is set against it.
    this.vents(frame, now);
    this.storm(frame, now);
    this.bangs(frame, now);
    this.bells(frame, now);
    this.crossing(frame, now);

    // Returns are scheduled, not fired: §5 wants them ordered by range across
    // a three-second window so the player "literally hears the sweep resolve
    // the map". Firing them together would be the same information with the
    // part that makes it information removed.
    //
    // The rung is held until the last of them is in. A ping is SIG 95, so its
    // own returns come back into the player's plant at its loudest.
    for (const echo of frame.returns) {
      const at = now + returnDelayS(echo.rangeM);
      const near = 1 - Math.min(1, echo.rangeM / ACTIVE_SONAR.REVEAL_RADIUS_M);
      this.sink.ret(at, echo.pan, near, echo.contactId);
      this.raise('self', now, at - now + 0.3);
    }

    // Bounded: a long match raises thousands of events, and the guard only has
    // to cover a redelivery of the tick in hand.
    if (frame.tick !== this.lastTick) {
      this.lastTick = frame.tick;
      if (this.played.size > 256) {
        for (const key of this.played) {
          if (!key.startsWith(`${frame.tick}:`)) this.played.delete(key);
        }
      }
    }
  }

  /**
   * Write the world bus: §4's own-noise attenuation times §2's chain.
   *
   * Called by the engine rather than from `update`, and every tick rather
   * than only on a tick a self frame arrived, for the reason the engine's own
   * every-tick block gives about speech: a contact's arrival and departure
   * are events of the *contact* bus, and a world bus that only moved when the
   * player's own force changed would hold a stale duck across them. The
   * arithmetic still lives here, because the §4 half of it does.
   *
   * It is also called *after* `update` has voiced this tick's events, not
   * before. Writing it first cost the duck a whole Echo tick: the exposure
   * strike would land 200 ms before the world gave way to it, which is long
   * enough to hear as two separate things rather than one consequence.
   *
   * `chain` is every claim on the chain that is not this mixer's own — in
   * practice the contact rung (#707). Speech is deliberately **not** folded
   * in: §13 puts the world's cell under a line at 1, and handing it here
   * would let a line outrank an own cue's 0.55 and quietly *raise* the world
   * mid-sentence, which is the opposite of what that cell is for.
   *
   * And the contact's claim is waived for whatever arrived before a hull that has
   * gone quiet has had its swell. §4 promises that swell "whatever the rest are
   * doing", and with an arrival on the chain for nearly half of a match it would be as
   * often under a duck as not. Waived, and not put off until the swell is over, or a
   * contact the open sea has already sounded over then shuts it.
   */
  applyChain(chain: BusRung | null, now: number, arrivedAt = Number.POSITIVE_INFINITY): void {
    const opening = now < this.hushUntil;
    const claim = opening || arrivedAt < this.hushUntil ? null : chain;
    const duck = duckFor('world', louderRung(this.rungAt(now), claim));
    const last = this.written;
    // Whichever half moved says how fast; a tick on which neither did goes on
    // with the ramp it is in the middle of. A swell opens on §4's own ramp though
    // it lifts a contact's claim as well: on the slow one the water had not got
    // there when its three seconds were up.
    if (duck < last.chain) last.rampS = WATER_RAMP_S.AWAY;
    else if (duck > last.chain && !opening) last.rampS = WATER_RAMP_S.BACK;
    else if (duck !== last.chain || this.worldGain !== last.own) {
      last.rampS = WATER_RAMP_S.OWN_NOISE;
    }
    last.chain = duck;
    last.own = this.worldGain;
    this.sink.world(this.worldGain * duck, now, last.rampS);
  }

  /**
   * Whether a cue of this kind is news, claiming it if so: the first on its tick,
   * and for some kinds the first in a while (`SAME_EVENT_S`).
   *
   * §4 states the rule for the bite: "six copies of one sound at one instant is
   * not six pieces of news; it is one piece of news at six times the amplitude".
   * It is as true of the rest, and only the bite had been given it. Four hulls
   * breaking silence together, which is what an ambush is, came out 11 dB over
   * one, and eight went through the ceiling (#2229). The screen keeps them apart,
   * with a ring, a pulse or a log row to each hull, because it can hold eight at
   * one instant and the ear cannot hold eight copies of one sound.
   */
  private once(cue: Cue, tick: number): boolean {
    const last = this.soundedOn.get(cue);
    const sinceS = last === undefined ? Infinity : (tick - last) / SIM.TICK_HZ;
    if (sinceS === 0 || sinceS < (SAME_EVENT_S[cue] ?? 0)) return false;
    this.soundedOn.set(cue, tick);
    return true;
  }

  /**
   * The vents: the one under a hull, and any that went off.
   *
   * The first of a stir takes the rung for a moment, because the roar a vent stands in
   * is on the world bus and is the loudest water there is. The rest of it is state,
   * and a bed that held the water down for twenty-five seconds would be the Lid's
   * mistake (§4). Two going off on one tick are one sound, and it is the one with
   * somebody in it, or else the nearer.
   */
  private vents({ vent, bursts = [] }: SelfAudioFrame, now: number): void {
    const news = vent?.news === true;
    this.sink.stir(stirMixFor(vent), vent?.pan ?? 0, news, now);
    if (news) {
      this.count('VentStirring');
      this.raise('self', now, STIR_NEWS_S);
    }
    const [burst] = [...bursts].sort(
      (a, b) => Number(b.caught) - Number(a.caught) || b.near - a.near
    );
    if (burst === undefined) return;
    this.sink.eruption(now, burst, burstLevelFor(burst, this.worldGain));
    this.count('Eruption');
    if (burst.caught) this.raise('self', now, BURST_S);
  }

  /**
   * The storm on a hull. It takes the rung for the breath and no longer, for the stir's
   * reason: it may stand for half a minute, and the water is what the player moves by.
   */
  private storm({ storm }: SelfAudioFrame, now: number): void {
    const news = storm?.news === true;
    this.sink.storm(stormMixFor(storm), storm?.pan ?? 0, news, now);
    if (!news) return;
    this.count('Storm');
    this.raise('self', now, STORM_NEWS_S);
  }

  /**
   * The tone, and what answers it. It claims nothing while it is held, for the stir's
   * reason, and the reply does. That is placed once it is nearly due, so that what the tone
   * rings off into is not pushed down for it, and so that it can still be let go.
   */
  private tone({ tone, events }: SelfAudioFrame, now: number): void {
    this.sink.tone(toneGainFor(tone), this.toneStop(tone, events), now, tone?.name?.interval);
    this.name = tone?.name;
    const answered = events.find((event) => event.tone?.answered === true)?.tone;
    if (answered !== undefined) {
      this.answer = { at: now + REPLY_LAG_S, interval: answered.interval };
    }
    if (this.answer === null || this.answer.at >= now + TOLL_HORIZON_S) return;
    this.sink.reply(Math.max(now, this.answer.at), this.answer.interval);
    this.count('Reply');
    this.raise('self', now, REPLY_S);
    this.answer = null;
  }

  /**
   * How what was being heard stopped, if it did, with `next` to be heard from now on — §4, "Two
   * names are two tones".
   */
  private toneStop(next: ToneHeard | undefined, events: readonly SelfEvent[]): ToneStop {
    const { name } = this;
    if (name === undefined) {
      // Several that are nobody's name are one tone. Any hull's break is a break in it, or nobody
      // would hear that one had failed, and it is finished when the last of them is.
      const ends = events.flatMap(({ tone }) => tone ?? []);
      if (ends.some(({ heldS, ofS }) => heldS < ofS)) return 'broken';
      return ends.length > 0 && next === undefined ? 'held' : null;
    }
    // A name is its own hull's, and stops for nobody else's.
    const isIt = (unitId?: number, interval?: ToneInterval): boolean =>
      unitId === name.unitId && interval === name.interval;
    const end = events.find(
      ({ unitId, tone }) => tone !== undefined && isIt(unitId, tone.interval)
    );
    if (end?.tone !== undefined) return end.tone.heldS < end.tone.ofS ? 'broken' : 'held';
    return isIt(next?.name?.unitId, next?.name?.interval) ? null : 'lost';
  }

  /**
   * Own mines and charges going off. Those of one tick are one bang, the nearest's, and
   * so are any inside `BANG_GAP_S` of the last, which are in the next: struck once for
   * each, a minefield under a column was a roll of drums. The first of them is with the
   * picture, and one that begins within `BANG_S` of the last strays (`STRAY_S`).
   */
  private bangs({ bangs = [] }: SelfAudioFrame, now: number): void {
    for (const bang of bangs) if (bang.near >= (this.owed?.near ?? 0)) this.owed = bang;
    if (this.owed === null || now - this.lastBangAt < BANG_GAP_S) return;
    const at = now - this.lastBangAt < BANG_S ? now + this.stray() * STRAY_S : now;
    this.sink.bang(at, this.owed);
    this.count('Bang');
    this.raise('self', at, BANG_S);
    this.lastBangAt = at;
    this.owed = null;
  }

  /**
   * The bells: every stroke there is, and no two of a walk's together, since how many there
   * are is what a restart says. Late ones wait and are not bunched, for the same reason.
   * Each is struck where its row is drawn by then, and not where it was when they rang (§3).
   * What rings now ends what was still tolling.
   */
  private bells({ bells, tolling, tick }: SelfAudioFrame, now: number): void {
    if (bells !== undefined && tick !== this.rangOn) {
      this.rangOn = tick;
      this.tolls = strokesFor(bells.call, bells.bells.length, this.stray).map((stroke, i) => ({
        ...stroke,
        at: now + stroke.lagS,
        bell: bells.bells[i]!,
        row: i,
      }));
      this.count('Bells');
    }
    const lateS = Math.max(0, now - (this.tolls[0]?.at ?? now));
    for (const toll of this.tolls) {
      toll.at += lateS;
      toll.bell = tolling?.[toll.row] ?? toll.bell;
    }
    while (this.tolls.length > 0 && this.tolls[0]!.at < now + TOLL_HORIZON_S) {
      const { at, bell, level, cents } = this.tolls.shift()!;
      this.sink.bell(at, bell, { level, cents });
      this.raise('self', now, at - now + BELL_S);
    }
  }

  /**
   * The hull in hand going through the layer. One begun while the last is sounding is the
   * same one: a player going through the hulls of a group that is crossing takes up each as
   * it does, and the group went through the once.
   */
  private crossing({ crossed }: SelfAudioFrame, now: number): void {
    if (crossed !== true || now - this.lastCrossingAt < CROSSING_S) return;
    this.sink.crossing(now);
    this.count('Crossing');
    this.raise('self', now, CROSSING_S);
    this.lastCrossingAt = now;
  }

  /** Voice one event. Returns whether a cue actually sounded. */
  private voice(event: HeardEvent, now: number, tick: number): boolean {
    switch (event.kind) {
      case SelfEventKind.Ping:
        if (event.routine === true) {
          // Nobody slammed this door. A picket pings every twenty seconds for as
          // long as it lives, and the commander's own cue for each would teach
          // the commander to stop hearing their own. Counted apart from an order,
          // so a picket on the same tick does not swallow the ping that was asked for.
          if (!this.once('routine ping', tick)) return false;
          this.sink.routinePing(now);
          return true;
        }
        if (!this.once(event.kind, tick)) return false;
        this.sink.transmit(now);
        this.raise('self', now, 1.5);
        return true;
      case SelfEventKind.BreakSilence:
        if (!this.once(event.kind, tick)) return false;
        this.sink.breakSilence(now);
        this.raise('self', now, 2);
        return true;
      case SelfEventKind.Exposed:
        if (event.bearing === undefined) {
          // A unit lit without its side's one bearing (#1290). The ping's
          // strike is the one that carries the bearing, panned; centred copies
          // beside it on the same tick would drag the image to the middle, so
          // an unpanned strike sounds only on a tick with no bearing at all,
          // and only once. The server sends no such tick since #1300: every
          // lit hull is told on the ping's first pass, beside the bearing.
          if (this.tickHasBearing || this.bareStrikeTick === tick) return false;
          this.bareStrikeTick = tick;
          this.sink.exposure(now, 0, 1);
        } else {
          // cos of the bearing turned with the camera, for the contact voices'
          // reason: stereo is the screen's horizontal axis, not world east (#1324).
          const pan = Math.cos(screenBearing(event.bearing, this.yawRad));
          this.sink.exposure(now, pan, this.again(event.contactId, tick) ? STILL_PINGING.LEVEL : 1);
        }
        this.raise('self-exposure', now, STRUCK_S);
        return true;
      case SelfEventKind.Damaged: {
        const last = this.underFireTick.get(event.unitId);
        this.underFireTick.set(event.unitId, tick);
        if (last !== undefined && tick - last < UNDER_FIRE_REARM_TICKS) return false;
        if (!this.once(event.kind, tick)) return false;
        this.sink.underFire(now);
        this.raise('self', now, 0.5);
        return true;
      }
      case SelfEventKind.HarvesterIdle:
        // No rung: a chore may not duck the water. The ui bus sits outside
        // the precedence chain, and this cue is one reason that stays true. It
        // climbs half as fast as the plant does, so a harvester falling idle is
        // heard by the player whose other harvesters are what is loud.
        if (!this.once(event.kind, tick)) return false;
        this.sink.notice(now, Math.max(1, Math.sqrt(this.plant)));
        return true;
      case SelfEventKind.SourBleed: {
        // One bite per Echo tick however many hulls crossed on it: a group
        // ordered shallow crosses together. §4 decides it, and `once` says why.
        if (!this.once(event.kind, tick)) return false;
        this.sink.sourBite(now);
        this.raise('self', now, SOUR_BITE_S);
        return true;
      }
      case SelfEventKind.Lost:
        // One, however many went: a Freighter can take six hulls down with it on
        // one tick, and a fight that is being lost loses them seconds apart. The
        // log has a row for each, and what took it: a cue for each cause would be
        // five sounds to learn, for news nobody can act on.
        if (!this.once(event.kind, tick)) return false;
        this.sink.loss(now);
        this.raise('self', now, LOSS_S);
        return true;
      case SelfEventKind.WentLoud:
        // Deliberately silent, and the one case here that is. Every other
        // event names something the ear could not otherwise know; this one
        // names the ear's own subject. The self-noise bed is already a
        // function of fleet SIG, so a hull crossing §3's red stop is the bed
        // climbing — a cue on top of it would be the mix announcing what the
        // mix is doing, and it would spend headroom §12 reserves for the
        // exposure strike. The news gets the flash and the log row (#623);
        // whether it ever earns a sound of its own is a mix decision and is
        // not one this change makes.
        return false;
      case SelfEventKind.ToneEnded:
        // Voiced by `tone`, with the state it is the end of.
        return true;
      case SelfEventKind.Fired:
        // Counted here and sounded once `update` has read the whole tick, so a
        // broadside is one heavy sound and not twelve light ones. No rung: a gun
        // is your own noise, which §1 wants heard and §13 lets nothing duck for,
        // and one that pushed the water down would do it for the whole fight.
        this.shots++;
        return true;
    }
  }

  /**
   * Whether a strike is the next ping of a contact that has lit the player already,
   * a short while ago, remembering it either way.
   *
   * A picket's set lights a base every twenty seconds for as long as the siege lasts,
   * and struck in full each time the loudest thing in the game was a clock (#2229).
   * It is §5's reason for a picket of the player's own having a small sound, from the
   * other end. By the contact and not by the bearing, which is taken from whichever
   * hull stands nearest: a siege swings round the compass, and two enemies in one
   * quarter of it are one.
   *
   * One the chart cannot place is struck in full, which is the safe way to be wrong.
   */
  private again(contactId: number | undefined, tick: number): boolean {
    if (contactId === undefined) return false;
    const last = this.litBy.get(contactId);
    this.litBy.set(contactId, tick);
    return last !== undefined && tick - last < STILL_PINGING.WITHIN_S * SIM.TICK_HZ;
  }

  private raise(rung: keyof SelfMixer['claims'], now: number, seconds: number): void {
    // A second cue on the same rung may lengthen the claim and never shorten it:
    // a knock landing inside a ping used to let the water back up over the ping.
    this.claims[rung] = Math.max(this.claims[rung], now + seconds);
  }

  /**
   * Note a tick nobody could hear, so what is heard next still agrees with the
   * log: an engagement that opened behind a hidden tab is not a new one when the
   * tab comes back (docs/ui-ux.md §5), and what was waiting its turn is old news.
   */
  miss(frame: SelfAudioFrame): void {
    this.dropWaiting();
    for (const event of frame.events) {
      if (event.kind === SelfEventKind.Damaged) this.underFireTick.set(event.unitId, frame.tick);
    }
  }

  /**
   * The fleet is no longer being described: nothing of its own is sounding, and
   * its noise is no longer in the player's ears (§3, "A picture that stops").
   *
   * `deciding` is the snapshot that decided a mission. Nothing of it is voiced but the reply
   * to a tone finished on it. That is placed at once and claims nothing, because no tick
   * follows to place it nearer the time or to give the claim back.
   */
  letGo(deciding: SelfAudioFrame | null = null, now = 0): void {
    this.fleet.sig = 0;
    this.plantOf.sig = 0;
    this.silent = false;
    this.unclaim();
    this.worldGain = 1;
    this.hushUntil = 0;
    this.name = undefined;
    this.dropWaiting();
    const answered = deciding?.events.find(({ tone }) => tone?.answered === true);
    if (answered === undefined) return;
    this.sink.reply(now + REPLY_LAG_S, answered.tone?.interval);
    this.count('Reply');
  }

  /**
   * Let go of what was waiting its turn: a shot or a bang inside the gap after the last, the
   * rest of a toll, or a reply. Whoever was to hear it has stopped listening, and it would sound on
   * its own when they came back. One list, because `miss` and `letGo` each kept one, and
   * `miss`'s forgot the shots (#2523).
   */
  private dropWaiting(): void {
    this.shots = 0;
    this.owed = null;
    this.tolls = [];
    this.answer = null;
  }

  reset(): void {
    this.played.clear();
    this.fired.clear();
    this.underFireTick.clear();
    this.soundedOn.clear();
    this.litBy.clear();
    this.fleet.sig = 0;
    this.plantOf.sig = 0;
    this.silent = false;
    this.loudUntil = 0;
    this.bareStrikeTick = -1;
    this.hushUntil = 0;
    this.name = undefined;
    this.dropWaiting();
    this.lastGunsAt = Number.NEGATIVE_INFINITY;
    this.lastBangAt = Number.NEGATIVE_INFINITY;
    this.rangOn = -1;
    this.lastCrossingAt = Number.NEGATIVE_INFINITY;
    this.unclaim();
  }

  private unclaim(): void {
    this.claims['self-exposure'] = 0;
    this.claims.self = 0;
    this.claims.world = 0;
  }
}
