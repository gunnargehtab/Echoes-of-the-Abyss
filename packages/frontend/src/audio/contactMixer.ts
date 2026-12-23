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

import type { Biome, Faction, FaunaSpecies, OrdnanceKind, ResolutionTier } from '@echoes/shared';
import { SIM } from '@echoes/shared';
import type { VoiceInputs } from './contactVoice.ts';
import type { VoiceAllocator } from './voiceAllocator.ts';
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
  /** Seconds until the player's own ping hears this contact answer, on the tick it goes out. */
  echoDelayS?: number;
  /**
   * This is the tick the contact was acquired on: the renderer's call, because
   * its brackets close on the same one and the two are one event (§3, §11).
   */
  acquired?: boolean;
}

export interface ContactAudioFrame {
  /** Server tick this snapshot resolved on. */
  tick: number;
  entries: ContactAudioEntry[];
}

/**
 * How long a contact stays news, seconds — §13. TUNABLE.
 *
 * Long enough for its first two thumps to be heard with the water held back,
 * and short enough that the water is back before the next contact, which in a
 * skirmish is about six seconds away.
 */
export const NEWS_S = 2.5;

/**
 * Seconds from one arrival to the next where several land on one tick. TUNABLE.
 *
 * A ping, or a match's first snapshot, resolves everything at once, and said at
 * once it was one blow: seven contacts landing together measured 3 dB over the
 * exposure strike, which §5 and §12 keep as the loudest event in the game
 * (#2229). Said in turn they are heard as several, the one worth most first.
 *
 * Short enough that a full bus of them (`MAX_CONTACT_VOICES`) is through inside
 * the 400 ms a minimap mark takes to arrive, so §2 holds for the last of them.
 */
export const ARRIVAL_GAP_S = 0.05;

/**
 * Seconds from one lock tone to the next where several are owed at once and no
 * ping's echoes are there to space them. TUNABLE. The tone is short, and the same
 * tone, so two of them closer than this are one tone twice as loud.
 */
export const LOCK_GAP_S = 0.12;

/** A contact this faded that comes back is a contact coming back: ten seconds unheard. */
const FADED = 0.5;

/** What the mixer remembers of a contact between snapshots, voiced or not. */
interface Remembered {
  /** The furthest it has ever been resolved. */
  best: ResolutionTier;
  freshness: number;
  /** Server tick it was last news on. */
  newsTick: number;
}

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
  /** Audio-clock time the last piece of news stops being one. */
  private newsUntil = 0;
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

  constructor(
    private readonly allocator: VoiceAllocator,
    private readonly createVoice: VoiceFactory
  ) {}

  get mode(): Spatialisation {
    return this.spatialisation;
  }

  /**
   * This mixer's claim on the Precedence Law's chain at `now` — §2, §13.
   *
   * `'contact'` while a contact is **news**, and not for as long as one is
   * tracked. §13 ducks a line for "a contact arriving mid-sentence" and §10
   * ducks the score for "a new contact": an arrival, both times. Until #707 the
   * row was claimed by nobody and ducked nothing. Since, it had been claimed by
   * any voice at all, on the reasoning that a voice which sounds without a
   * break is news without one, and in five counted skirmishes something was
   * tracked in 99 ticks of every hundred (#2229). So the water, the score and
   * the crew were each turned down for the whole of every match, and nothing
   * could be heard to give way to a contact because all of it already had.
   *
   * §6's margin does not lean on this any more either: `MARK_CEILING` holds it
   * on its own, Silent Running included.
   */
  rungAt(now: number): BusRung | null {
    return now < this.newsUntil ? 'contact' : null;
  }

  setSpatialisation(mode: Spatialisation): void {
    this.spatialisation = mode;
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

  /** What the live voices cost the bus between them — `crowdGain`'s argument. */
  get load(): number {
    let sum = 0;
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

    let arrivals = 0;
    let locks = 0;
    for (const { entry, news } of heard) {
      const result = this.allocator.allocate({
        contactId: entry.id,
        tier: entry.tier,
        // Freshness is the tie-break of last resort in the stealing policy, and
        // it is the right one: between two contacts of equal tier and age, the
        // one already fading is the one the player is least owed.
        gain: entry.freshness,
        tick: frame.tick,
        news,
      });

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
      if (this.known.get(entry.id)!.newsTick === frame.tick) {
        inputs.breaksInS = arrivals++ * ARRIVAL_GAP_S;
        this.newsUntil = now + NEWS_S;
      }
      // A ping finds everything in its radius on one tick, so each tone waits for
      // its contact's echo: ahead of the sweep it gave the sweep's answer away.
      if (entry.acquired === true) {
        inputs.lockInS = entry.echoDelayS ?? locks++ * LOCK_GAP_S;
      }
      voice.update(inputs, now);
    }
    if (this.live.size === 0) this.newsUntil = 0;
  }

  /**
   * Note a picture nobody could hear, so that a hidden tab coming back is not
   * told of everything it missed as though all of it had just happened.
   */
  miss(frame: ContactAudioFrame): void {
    const present = new Set(frame.entries.map((entry) => entry.id));
    for (const id of [...this.known.keys()]) if (!present.has(id)) this.known.delete(id);
    for (const entry of frame.entries) this.isNews(entry, frame.tick);
  }

  /**
   * Whether a contact is news on this tick, remembering what was known of it.
   *
   * Three things are: a contact never heard before, one resolved further than
   * it ever has been, and one back from ten seconds of silence — §3, "the
   * return of a sound that was dying is itself a warning". *Ever* is the word
   * that matters. A contact at the edge of a tier crosses it four or five times
   * a minute, and with twenty of them on the chart every crossing counted would
   * be news without end, which is where this rule came in.
   */
  private isNews(entry: ContactAudioEntry, tick: number): boolean {
    const known = this.known.get(entry.id);
    if (known === undefined) {
      this.known.set(entry.id, { best: entry.tier, freshness: entry.freshness, newsTick: tick });
      return true;
    }
    const returned = known.freshness < FADED && entry.freshness > known.freshness;
    if (entry.tier > known.best || returned) known.newsTick = tick;
    if (entry.tier > known.best) known.best = entry.tier;
    known.freshness = entry.freshness;
    return tick - known.newsTick < NEWS_S * SIM.TICK_HZ;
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
    if (entry.rangeM !== undefined) inputs.rangeM = entry.rangeM;
    if (entry.bearing !== undefined && this.spatialisation === 'stereo') {
      inputs.bearing = entry.bearing;
    }
    return inputs;
  }

  /** Stop everything — match end, context loss, or a muted mix. */
  clear(now: number): void {
    for (const voice of this.live.values()) voice.stop(now);
    this.live.clear();
    this.known.clear();
    this.newsUntil = 0;
    this.allocator.clear();
  }
}
