/**
 * Contacts in, voices out — docs/audio-direction.md §3.
 *
 * The mixer owns the correspondence between what the server resolved and what
 * the player hears. It is the layer where the two rules that matter meet:
 *
 * 1. **Fidelity is honest** (§2). A voice may never sound more certain than
 *    the tier that produced it. The mixer enforces that by *not carrying* the
 *    information rather than by asking the voice to ignore it — a Tier-1 entry
 *    has no bearing field at all, so there is nothing for a later change to
 *    accidentally start using.
 * 2. **Contact state is tick-aligned** (§12). `update` is driven by the 5 Hz
 *    Echo snapshot, never by the render loop. Contacts arrive on the tick, so
 *    a mix that moved a contact between ticks would be interpolating knowledge
 *    the server did not send. A family's own event train is not state and does
 *    not ride this clock — `ContactVoice` places it ahead on the audio clock,
 *    because holding a mechanism to the tick protects nothing here and leaves
 *    §8.1's faster families unrenderable (§12's scaffold status, #731).
 *
 * Deliberately free of Web Audio: the voice is injected. What has to be right
 * here is *which contact gets a voice and what it is told*, and that is pure
 * bookkeeping over `VoiceAllocator`. Tests exercise it with fake voices.
 */

import { ResolutionTier, SIM } from '@echoes/shared';
import type { Biome, Faction, FaunaSpecies, OrdnanceKind } from '@echoes/shared';
import { THUMP, levelFor, panFor, type VoiceInputs } from './contactVoice.ts';
import { identityFor } from './timbre.ts';
import { LIVE, type VoiceAllocator, type VoiceRequest } from './voiceAllocator.ts';
import type { BusRung } from './precedence.ts';

/**
 * One contact, reduced to what the mix is allowed to know about it.
 *
 * Built by the renderer, which already holds the tracked-contact map, the
 * terrain and the camera. Assembling it there rather than here is what keeps
 * this module ignorant of Pixi, of terrain payloads, and of the simulation.
 */
export interface ContactAudioEntry {
  /** Opaque per-observer contact handle. */
  id: number;
  tier: ResolutionTier;
  /** Biome at the reported position: PF as a DSP chain (§9). */
  biome: Biome;
  /**
   * Whether the thermocline is between it and the hull in hand: the last row of §9's
   * table, which is two depths and no biome. Tier 3+ only, and absent below that and
   * with no hull in hand. The renderer's call, since it holds both depths.
   */
  across?: true;
  /**
   * What the contact is — Tier 3+ only, exactly one of the three, and absent
   * below that so the mix cannot hint at what it is before the server said.
   *
   * `fauna` and `ordnance` are here for the same reason `faction` is: the mix
   * asks what a contact is rather than whose it is (docs/audio-direction.md
   * §8.1), and the renderer already draws and names both at this exact tier.
   * Carrying them discloses nothing new; *not* carrying them is what made a
   * classified creature borrow a navy's voice.
   */
  faction?: Faction;
  fauna?: FaunaSpecies;
  ordnance?: OrdnanceKind;
  /**
   * Whether it is a creature that has turned on something it heard (#2235), Tier 3+
   * only. Not withheld with the identity while §8's families are off: it says what
   * the contact is doing, which its mark and its row say too.
   */
  roused?: true;
  /**
   * On the tick it turned and no other, which makes it news (§3). The renderer's
   * call, as a lock is, because the log's row is written by the same one.
   */
  turned?: true;
  /**
   * 0-1 on `PERSISTENCE.GHOST_MARKER_DECAY_S`, computed by the renderer from
   * the same tracked-contact map the ghost markers fade on. One source of
   * truth, so the voice and the marker cannot disagree about how stale a
   * contact is.
   */
  freshness: number;
  /**
   * Azimuth from the listener, radians, turned with the camera so its cosine
   * is the screen's right (`screenPan.ts`, #1324). Absent at Tier 1 — there
   * is none.
   */
  bearing?: number;
  /** Range in metres. Absent at Tier 1 — the server sent no position. */
  rangeM?: number;
  /**
   * Seconds until this contact's lock tone, on the tick it was acquired and no
   * other. The renderer's call, both which and when, because its brackets close
   * then too and the two are one event (§3, §11).
   */
  lockInS?: number;
}

export interface ContactAudioFrame {
  /** Server tick this snapshot resolved on. */
  tick: number;
  entries: ContactAudioEntry[];
  /**
   * Contacts whose lock was still waiting for its echo and that are a track no
   * longer. The renderer's call, as the lock was, and its brackets are gone with it.
   */
  calledOff?: readonly number[];
}

/**
 * How long a contact stays news, seconds — §3, "News". TUNABLE.
 *
 * Long enough for an arrival's first two thumps to be heard with the water held
 * back. It is not short enough for the water to be back before the next one: in
 * counted skirmishes arrivals come four seconds apart on average and half of
 * them inside two, so the chain is theirs for a little under half of a match. Were
 * every contact made out better to claim it as well, which is more than half the
 * news there is, it would be two thirds (#2229).
 */
export const NEWS_S = 2.5;

/**
 * Seconds from one piece of news to the next where several land on one tick.
 * TUNABLE.
 *
 * A ping, or a match's first snapshot, resolves everything at once, and said at
 * once it was one blow: seven contacts landing together measured 3 dB over the
 * exposure strike, which §5 and §12 keep as the loudest event in the game
 * (#2229). Said in turn they are heard as several, the one worth most first.
 *
 * So §2's 30 ms is the first one's alone. The fourth is heard as its minimap mark
 * begins to show and the eighth as that mark is nearly full, which is what a
 * crowd costs, and a full bus of them (`MAX_CONTACT_VOICES`) is through inside
 * the 400 ms a mark takes to arrive.
 */
export const ARRIVAL_GAP_S = 0.05;

/**
 * Seconds from one lock to the next where several are owed at once and no ping's
 * echoes are there to space them. TUNABLE. The tone is short, and the same tone,
 * so two of them closer than this are one tone twice as loud.
 */
export const LOCK_GAP_S = 0.12;

/** A contact this faded that comes back is a contact coming back: ten seconds unheard. */
const FADED = 0.5;

/**
 * Whether a mission's fixture is being heard, or undefined for a contact that is
 * none — §3, "Decay".
 *
 * A fixture is what the server resolved to Tier 3 and named as nothing. Below that
 * tier the missing name says only that none was earned yet, so asking there would
 * have the mix sort a machine from a hull before the server had. Read off the entry
 * and not off what the voice is told, which has no name on anything while §8's
 * families are off.
 */
function struckOf(entry: ContactAudioEntry): boolean | undefined {
  if (entry.tier < ResolutionTier.Classification || identityFor(entry) !== undefined) return;
  // Exactly one is this snapshot: the renderer stamps a contact on the tick that
  // holds it (`contactAudioFrame`), so the first one without it is the strike's end.
  // Slack would hold the voice open past that, and a snapshot that came late could
  // let a second thump through.
  return entry.freshness >= 1;
}

/** What the mixer remembers of a contact between snapshots, voiced or not. */
interface Remembered {
  /** The furthest it has ever been resolved. */
  best: ResolutionTier;
  freshness: number;
  /** Server tick it was last news on. */
  newsTick: number;
  /** Whether that news is the contact arriving, and not something new about it. */
  arrived: boolean;
  /** Whether its voice has said so. News can have to wait for one. */
  said: boolean;
}

/**
 * A sound of a contact's that is on the clock and has not sounded: its echo, or
 * its lock.
 *
 * Both are placed up to three seconds ahead (§5), and a player who has just
 * pinged looks round while they come in. So each is moved with its contact until
 * it lands, by the rule its contact is placed by (§3).
 */
export interface Coming {
  aim(pan: number, now: number): void;
  /** Take it back unheard. */
  drop(): void;
}

/** Plays the lock tone at `at`, or does not where there is nothing to play it on. */
export type LockFactory = (at: number, pan: number, level: number) => Coming | null;

/** What the mixer needs of a voice. Narrow on purpose, so tests can fake it. */
export interface VoiceLike {
  update(inputs: VoiceInputs, now: number): void;
  stop(now: number): void;
  /** What the voice costs the bus, in voices sounding without a break. */
  readonly load: number;
}

export type VoiceFactory = (slot: number) => VoiceLike;

/**
 * Spatialisation mode (§11: "spatialisation is a rendering choice, never a
 * source of information the mono mix lacks").
 *
 * Mono collapses every pan to centre. It is safe precisely because bearing is
 * also in the contact log and on the scope — a player in mono loses the
 * convenience of hearing where something is, never the fact.
 */
export type Spatialisation = 'stereo' | 'mono';

export class ContactMixer {
  private readonly live = new Map<number, VoiceLike>();
  private readonly known = new Map<number, Remembered>();
  /** Echoes and locks still to land, by the contact they came off. */
  private coming: { contactId: number; at: number; sound: Coming; lock: boolean }[] = [];
  /** Audio-clock time the last arrival was heard. */
  private arrived = Number.NEGATIVE_INFINITY;
  /** What arrivals still landing cost over what `load` charges, and until when — `loadAt`. */
  private landing: { load: number; until: number }[] = [];
  private spatialisation: Spatialisation = 'stereo';
  /**
   * Whether a classified contact is heard as *what it is* — §8's families,
   * off by default (#731, docs/audio-direction.md §8).
   *
   * Off is enforced by *withholding the identity*, not by asking the voice to
   * ignore one, which is rule 1 at the top of this file pointed the other way:
   * a voice told nothing about identity has nothing to say about identity, and
   * `timbreFor(undefined)` already answers that with the tier's own thump
   * (timbre.ts, "No defaulting branch"). So this needs no branch in
   * `ContactVoice` and cannot drift out of step with one.
   *
   * Withholding is always the safe direction here. This is the one place a
   * fidelity leak could be introduced (`inputsFor` below), and every leak it
   * could introduce is the mix claiming *more* than the server sent.
   */
  private timbre = false;
  /** Whether the contacts already known come forward (`setOpen`). */
  private open = false;

  constructor(
    private readonly allocator: VoiceAllocator,
    private readonly createVoice: VoiceFactory,
    private readonly playLock: LockFactory = () => null
  ) {}

  get mode(): Spatialisation {
    return this.spatialisation;
  }

  /**
   * This mixer's claim on the Precedence Law's chain at `now` — §2, §13.
   *
   * `'contact'` while a contact that has **arrived** is news, and not for as
   * long as one is tracked. §13 ducks a line for "a contact arriving
   * mid-sentence" and §10 ducks the score for "a new contact": an arrival, both
   * times. Until #707 the row was claimed by nobody and ducked nothing. Since, it
   * had been claimed by any voice at all, on the reasoning that a voice which
   * sounds without a break is news without one, and in five counted skirmishes
   * something was tracked in 99 ticks of every hundred (#2229). So the water, the
   * score and the crew were each turned down for the whole of every match, and
   * nothing could be heard to give way to a contact because all of it already had.
   *
   * A contact made out better is news and does not claim it. The player has that
   * one already, and what is new about it is in its own voice: the wash, the veil
   * lifting, the lock.
   *
   * §6's margin does not lean on this any more either: `MARK_CEILING` holds it
   * on its own, Silent Running included.
   */
  rungAt(now: number): BusRung | null {
    return now < this.arrived + NEWS_S ? 'contact' : null;
  }

  /** When the arrival that claim is for was heard — `SelfMixer.applyChain`. */
  get arrivedAt(): number {
    return this.arrived;
  }

  setSpatialisation(mode: Spatialisation): void {
    this.spatialisation = mode;
  }

  /**
   * Whether the water is open (`SelfMixer.isOpen`), and with it the contacts the
   * player already knew come forward — §4: "the map audibly fills with things that
   * were always there". Takes on the next tick's update.
   */
  setOpen(open: boolean): void {
    this.open = open;
  }

  /** §8's timbre families on or off (#731). Takes on the next tick's update. */
  setTimbre(on: boolean): void {
    this.timbre = on;
  }

  get timbreOn(): boolean {
    return this.timbre;
  }

  /** Voices currently sounding. Exposed for the headless harness and tests. */
  get activeCount(): number {
    return this.live.size;
  }

  /**
   * What the live voices cost the bus between them at `now` — `crowdGain`'s argument.
   *
   * `underACue` is whether a cue of the player's own is sounding. A voice is charged
   * for a quarter of its period, the part of it that sounds, and what a ping finds
   * arrives on the ping's own snapshot: all of it inside half a second and under
   * the door. The two are one thing the player did, so an arrival is charged whole
   * until it has landed. On the quarter, a ping that found five alongside in a
   * trench would be as loud as being lit.
   */
  loadAt(now: number, underACue = false): number {
    let sum = 0;
    for (const { load, until } of this.landing) if (underACue && now < until) sum += load;
    for (const voice of this.live.values()) sum += voice.load;
    return sum;
  }

  /**
   * Reconcile the mix against one Echo snapshot.
   *
   * `now` is the audio clock, not the wall clock: voices schedule against the
   * same timeline the engine hands out, so a batch of contacts resolved on one
   * tick sounds like one tick.
   */
  update(frame: ContactAudioFrame, now: number): void {
    // --- Contacts that are gone ---------------------------------------------
    // A contact absent from the frame has passed its ghost decay in the
    // renderer, which is the only place that expiry is decided. The voice ends
    // on the Echo tick that follows, which is as precise as this layer is
    // permitted to be about a fact the server sent (§12). A voice's own
    // mechanism is finer than the tick and may be; when it stops is not, and
    // `stop` takes the mechanism's committed events down with it.
    const present = new Set(frame.entries.map((entry) => entry.id));
    for (const id of [...this.live.keys()]) {
      if (present.has(id)) continue;
      this.live.get(id)!.stop(now);
      this.live.delete(id);
      this.allocator.release(id);
    }
    for (const id of [...this.known.keys()]) if (!present.has(id)) this.known.delete(id);

    const heard = frame.entries.map((entry) => ({ entry, news: this.isNews(entry, frame.tick) }));
    // Asked for in the order they are owed, so a slot that has come free goes to
    // the contact worth most and not to the one the chart happened to list first.
    heard.sort(
      (a, b) =>
        Number(b.news) - Number(a.news) ||
        b.entry.tier - a.entry.tier ||
        b.entry.freshness - a.entry.freshness ||
        (a.entry.rangeM ?? Infinity) - (b.entry.rangeM ?? Infinity) ||
        a.entry.id - b.entry.id
    );

    const request = ({ entry, news }: (typeof heard)[number]): VoiceRequest => ({
      contactId: entry.id,
      tier: entry.tier,
      // Freshness is the tie-break of last resort in the stealing policy, and
      // it is the right one: between two contacts of equal tier and age, the
      // one already fading is the one the player is least owed.
      gain: entry.freshness,
      tick: frame.tick,
      news,
    });
    // Those that have a voice are brought up to date before anyone asks for one,
    // or who may be taken from is judged on what was true a tick ago.
    for (const each of heard)
      if (this.allocator.has(each.entry.id)) this.allocator.allocate(request(each));

    let turn = 0;
    let struck = false;
    for (const each of heard) {
      const { entry, news } = each;
      // A fixture still waiting for a voice waits for its next strike too. Given one
      // between them it would claim an arrival, and duck the water, for silence.
      if (struckOf(entry) === false && !this.live.has(entry.id)) continue;
      const result = this.allocator.allocate(request(each));

      if (result.stolen !== null) {
        const victim = this.live.get(result.stolen.contactId);
        if (victim !== undefined) {
          victim.stop(now);
          this.live.delete(result.stolen.contactId);
        }
      }

      // Refused: the bus is full of contacts worth more than this one. The
      // player still sees it — refusing a voice removes a convenience, not a
      // fact (§11).
      if (result.voice === null) continue;

      let voice = this.live.get(entry.id);
      if (voice === undefined) {
        voice = this.createVoice(result.voice.slot);
        this.live.set(entry.id, voice);
      }

      const inputs = this.inputsFor(entry);
      if (!news) {
        inputs.known = true;
        inputs.forward = this.open;
      }
      const known = this.known.get(entry.id)!;
      if (news && !known.said) {
        inputs.breaksInS = turn++ * ARRIVAL_GAP_S;
        if (known.arrived) {
          // The first of several has the accent for all of them. Seven thumps each
          // landing hard, inside a third of a second, were as loud as being lit.
          inputs.accent = !struck;
          struck = true;
          this.arrived = now;
        }
      }
      // It is being heard, whether or not it was still news when a voice came
      // free. One that was not is announced by nothing, and by no later news either.
      known.said = true;
      voice.update(inputs, now);
    }
    if (this.live.size === 0) this.arrived = Number.NEGATIVE_INFINITY;
    // Beside what is still landing and not in place of it, or a sixth contact on the
    // tick after a ping lets go of the charge for the five it found.
    this.landing = this.landing.filter(({ until }) => now < until);
    if (turn > 0) {
      const until = now + turn * ARRIVAL_GAP_S + THUMP.HOLD_S + 2 * THUMP.DECAY_S;
      this.landing.push({ load: turn * (1 - THUMP.DUTY), until });
    }

    this.placeComing(frame, now);
  }

  /**
   * Stand everything still to land where its contact is now, let go of the locks
   * that are called off, and add this tick's.
   */
  private placeComing(frame: ContactAudioFrame, now: number): void {
    const off = new Set(frame.calledOff);
    this.coming = this.coming.filter(({ contactId, at, sound, lock }) => {
      if (at <= now) return false;
      if (!lock || !off.has(contactId)) return true;
      sound.drop();
      return false;
    });
    const pans = new Map(frame.entries.map((entry) => [entry.id, this.panOf(entry)]));
    for (const { contactId, sound } of this.coming) {
      const pan = pans.get(contactId);
      if (pan !== undefined) sound.aim(pan, now);
    }
    for (const entry of frame.entries) {
      // What an acquisition is, the renderer says; no tier below Track can have one.
      if (entry.lockInS === undefined || entry.tier < ResolutionTier.Track) continue;
      const at = now + entry.lockInS;
      this.follow(entry.id, at, this.playLock(at, pans.get(entry.id)!, levelFor(entry)), true);
    }
  }

  /**
   * Move `sound` with its contact until it lands at `at`. The engine hands a ping's
   * echoes here. An echo is on its way whatever becomes of what it came off, and a
   * lock is not: that one says something of the contact as it is.
   */
  follow(contactId: number, at: number, sound: Coming | null, lock = false): void {
    if (sound !== null) this.coming.push({ contactId, at, sound, lock });
  }

  /** What has not sounded yet does not. */
  private dropComing(now: number): void {
    for (const { at, sound } of this.coming) if (at > now) sound.drop();
    this.coming = [];
  }

  /**
   * The picture is gone, and nothing more of it is to be heard: every voice fades
   * as it would on a frame that left its contact out, and what has not sounded
   * does not.
   */
  letGo(now: number): void {
    this.dropComing(now);
    this.update({ tick: 0, entries: [] }, now);
  }

  /**
   * Note a picture nobody could hear, so that a hidden tab coming back is not
   * told of everything it missed as though all of it had just happened.
   *
   * Nor of what it had pinged for. An echo and a lock are on a clock that has
   * stopped, and however long the tab is away they are as far off when it returns:
   * the answers of a ping came in over a chart that had been empty for ten minutes.
   */
  miss(frame: ContactAudioFrame, now: number): void {
    this.dropComing(now);
    const present = new Set(frame.entries.map((entry) => entry.id));
    for (const id of [...this.known.keys()]) if (!present.has(id)) this.known.delete(id);
    for (const entry of frame.entries) {
      this.isNews(entry, frame.tick);
      this.known.get(entry.id)!.said = true;
    }
  }

  /**
   * Whether a contact is news on this tick, remembering what was known of it.
   *
   * Four things are: a contact never heard before, one resolved further than
   * it ever has been, one back from ten seconds of silence — §3, "the
   * return of a sound that was dying is itself a warning" — and a creature that has
   * turned, which the renderer counts once a turn. *Ever* is the word
   * that matters. A contact at the edge of a tier crosses it four or five times
   * a minute, and with twenty of them on the chart every crossing counted would
   * be news without end, which is where this rule came in.
   */
  private isNews(entry: ContactAudioEntry, tick: number): boolean {
    const known = this.known.get(entry.id);
    if (known === undefined) {
      // Unless it is an echo already. The chart keeps its ghosts through a lost
      // signal, so the first snapshot back has them in it.
      const live = entry.freshness >= LIVE;
      this.known.set(entry.id, {
        best: entry.tier,
        freshness: entry.freshness,
        newsTick: live ? tick : Number.NEGATIVE_INFINITY,
        arrived: true,
        said: !live,
      });
      return live;
    }
    const returned = known.freshness < FADED && entry.freshness > known.freshness;
    const further = entry.tier > known.best;
    if (returned || further || entry.turned === true) {
      // One made out better before it was ever heard is still arriving.
      known.arrived = returned || (known.arrived && !known.said);
      known.said = false;
      known.newsTick = tick;
    }
    if (further) known.best = entry.tier;
    known.freshness = entry.freshness;
    return tick - known.newsTick < NEWS_S * SIM.TICK_HZ;
  }

  /** Where a contact is heard, by the one rule its voice, its echo and its lock share. */
  private panOf(entry: ContactAudioEntry): number {
    return this.spatialisation === 'mono' ? 0 : panFor(entry.tier, entry.bearing);
  }

  /**
   * Entry to voice inputs.
   *
   * The one place where a tier is turned into what the ear is told, and so the
   * one place a fidelity leak could be introduced. It carries `bearing` and
   * `rangeM` straight through: the renderer has already withheld them at
   * Tier 1, and re-deriving them here from anything would be this layer
   * inventing knowledge.
   */
  private inputsFor(entry: ContactAudioEntry): VoiceInputs {
    const inputs: VoiceInputs = {
      tier: entry.tier,
      biome: entry.biome,
      freshness: entry.freshness,
    };
    if (this.timbre) {
      if (entry.faction !== undefined) inputs.faction = entry.faction;
      if (entry.fauna !== undefined) inputs.fauna = entry.fauna;
      if (entry.ordnance !== undefined) inputs.ordnance = entry.ordnance;
    }
    if (entry.across === true) inputs.across = true;
    if (entry.roused === true) inputs.roused = true;
    const struck = struckOf(entry);
    if (struck !== undefined) inputs.struck = struck;
    if (entry.rangeM !== undefined) inputs.rangeM = entry.rangeM;
    if (entry.bearing !== undefined && this.spatialisation === 'stereo') {
      inputs.bearing = entry.bearing;
    }
    return inputs;
  }

  /** Stop everything — match end, context loss, or a muted mix. */
  clear(now: number): void {
    this.dropComing(now);
    for (const voice of this.live.values()) voice.stop(now);
    this.live.clear();
    this.known.clear();
    this.arrived = Number.NEGATIVE_INFINITY;
    this.landing = [];
    this.allocator.clear();
  }
}
