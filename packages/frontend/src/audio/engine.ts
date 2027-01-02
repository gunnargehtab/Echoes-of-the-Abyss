/**
 * The audio engine — the bus graph from docs/audio-direction.md §12.
 *
 * §1 states the premise this whole module serves: the mix is the *primary*
 * information channel, not decoration on top of one. Everything here exists to
 * make that channel trustworthy — the voice cap so the low band stays legible,
 * the tick alignment so the mix never implies knowledge the server did not
 * send, the ducking so a contact is never buried under music.
 *
 *   AudioContext
 *   ├── musicBus  ──────────► trim ──┐
 *   ├── worldBus  ──────────► trim ──┤
 *   ├── contactBus ─────────► trim ──┤
 *   ├── speechBus ──────────► trim ──┼──► master ──► destination
 *   ├── selfBus   ──────────► trim ──┤
 *   └── uiBus     ──────────► trim ──┘
 *
 * The one node after master is the output ceiling — see CEILING below. Nothing
 * reaches the device without passing through it.
 *
 * The trims are user volume (docs/audio-direction.md §11 — independent buses,
 * contacts boostable to +12 dB) and are deliberately separate nodes: the bus
 * gains belong to the Precedence Law and the self mixer, which write them on
 * the tick, and a user slider must not fight that.
 *
 * **Audio is presentation only.** No audio state may feed back into the
 * simulation, and the mix must never be the reason two clients disagree
 * (§12, determinism note). Nothing in this directory imports from the
 * simulation, and the backend has no idea it exists.
 *
 * Two deliberate departures from §12, both recorded in the doc:
 *
 * 1. **The music sidechain is the Precedence Law's, not a compressor's.** Web
 *    Audio's DynamicsCompressorNode has no sidechain input — there is no way to
 *    key one node's compression from another's level. What §10 wants of it is
 *    that "a new contact ducks the score", and the mixer knows when a contact is
 *    new, so the duck is `writeChain`'s row for one, on §10's attack.
 *
 * 2. **Voices are synthesised, not sampled.** The repository ships no audio
 *    assets, and sonar is unusually well suited to synthesis: tonal returns
 *    and filtered noise beds are what the material actually is. The buffer
 *    path is here for when banks exist; §12's Opus/AAC format requirement
 *    applies to those banks and not to the prototype.
 */

import {
  SIM,
  type ComplaintLevel,
  type EchoMarkKind,
  type MissionSpeaker,
  type MissionVoice,
} from '@echoes/shared';
import {
  ContactMixer,
  type Coming,
  type ContactAudioFrame,
  type Spatialisation,
} from './contactMixer.ts';
import { ContactVoice, playLockTone } from './contactVoice.ts';
import { playBell } from './bells.ts';
import { playBang } from './chargeBang.ts';
import { playCrossing } from './crossing.ts';
import { StirBed, playEruption, stirMixFor } from './eruption.ts';
import { StormBed, stormMixFor } from './storm.ts';
import { ToneBed, playReply } from './tone.ts';
import { ensureTailNoise } from './tail.ts';
import { atAudioTime } from './layer.ts';
import { BUTTERWORTH_DB, ensureNoiseBuffer } from './noise.ts';
import { MarkBed } from './markBed.ts';
import { TunedBed, tunedMixFor, type TunedInputs, type TunedMix } from './tunedBed.ts';
import { WaterBed, waterMixFor } from './waterBed.ts';
import { ComplaintBed } from './complaintBed.ts';
import { duckFor, louderRung, type BusRung } from './precedence.ts';
import { SelfMixer, type SelfAudioFrame } from './selfMixer.ts';
import { playSounderCall } from './sounderCall.ts';
import { playHail, readingSeconds } from './speechVoice.ts';
import { Score, scoreMixFor } from './score.ts';
import {
  SelfBed,
  SourBed,
  playBreakSilence,
  playExposure,
  playNotice,
  playOwnGuns,
  playRoutinePing,
  playPingReturn,
  playPingTransmit,
  playLoss,
  playSourBite,
  playUnderFire,
} from './selfVoice.ts';
import { MAX_CONTACT_VOICES, VoiceAllocator } from './voiceAllocator.ts';
import { createSpeakerProfile, type SpeakerProfile } from './speakerProfile.ts';
import { InterfaceCueGate, playInterfaceCue, type InterfaceCue } from './interfaceCue.ts';

/** SPEC — docs/audio-direction.md §12. Milliseconds per Echo tick. */
export const AUDIO_BUDGET_MS = 1;

/**
 * Master gain, chosen for the doc's -18 LUFS / -1 dBTP target.
 *
 * The headroom is not spare: §12 makes the exposure cue "deliberately the
 * loudest event in the game", so the mix has to sit low enough that being
 * heard can still be louder than everything else.
 */
export const MASTER_GAIN = 0.5;

/**
 * How the score gives way — §10: "on a 40 ms attack", as time constants. How far
 * down is §13's table and nowhere else: it had been written twice, once there and
 * once as a level measured off the contact bus, and applied both times took the
 * score 19.6 dB down under anything tracked (#2229).
 */
const SCORE_DUCK = { ATTACK_S: 0.04 / 3, RELEASE_S: 0.6 } as const;

/**
 * How the player's own bed stands back for what shares its bus: §13's `self`
 * cell under an exposure, and one step under any other cue of its own. And under the
 * Sounder's call, which lies in the plant's own octaves (§5).
 */
const BED_UNDER = { EXPOSURE: duckFor('self', 'self-exposure'), CUE: 0.55 } as const;

/**
 * How long the plant and the score take to go once there is no fleet to follow,
 * as a time constant: a machine winding down, not one switched off (§3, "A
 * picture that stops is let go").
 */
const WIND_DOWN_S = 1.2;

/**
 * SPEC — docs/audio-direction.md §12: "-18 LUFS integrated, -1 dBTP".
 *
 * The integrated figure is a property of the material and MASTER_GAIN above
 * serves it. The true-peak figure is not: six buses sum into master, the world
 * bus goes to +6 dB under Silent Running (§4), the contact trim may add +12 dB
 * (§11), and the exposure strike is "deliberately the loudest event in the
 * game" (§5). Those are all correct individually and their *sum* is what
 * reaches the device, so nothing in the graph was holding the ceiling the doc
 * states — the mix simply ran past full scale and the device hard-clipped it.
 * Measured at the worst case the self bus alone can produce: 1.85, or +5.3 dB
 * past full scale.
 *
 * Clipping is not a quieter or dirtier version of the mix. It is broadband
 * distortion that arrives fastest exactly when the player is loudest, which
 * made a rising SIG band audibly painful rather than oppressive.
 *
 * A trim would be the wrong fix: it buys headroom by making the quiet mix
 * quieter, spending the dynamic range §4 needs in order to make being loud
 * *feel* like something, and it still clips whenever enough cues land at once.
 *
 * **Not a DynamicsCompressorNode**, which is the obvious tool and the wrong
 * one: Chromium's implementation applies an internal makeup gain that grows as
 * the threshold falls — measured at +3.4 dB with a -6 dB threshold and +7.0 dB
 * with -12 dB, on signal far below either. That silently raises the whole mix,
 * moves the integrated target this file's MASTER_GAIN exists to hold, and does
 * it by an amount no part of the spec predicts and other engines need not
 * match.
 *
 * So: a static soft-clip curve. It is exactly transparent below KNEE, bends
 * smoothly above it, and cannot exceed PEAK however hard it is driven. Every
 * engine renders it identically because it is arithmetic rather than a
 * behaviour, and it adds no gain, nothing to pump, and 4 ms: the oversampling's
 * own filters, which §2's 30 ms can spare.
 *
 * What it does not do is what a true look-ahead limiter would: the bend is
 * harmonic distortion rather than transparent gain reduction. That is the
 * trade being made deliberately — the material above KNEE was previously
 * being hard-clipped by the device, and a soft knee is strictly the gentler
 * of the two. A look-ahead limiter needs an AudioWorklet and is a larger
 * change than a hearing-safety fix should carry.
 */
const CEILING = {
  /** Linear. Below this the curve is the identity and the mix is untouched. */
  KNEE: 0.6,
  /**
   * What the curve approaches and never passes, linear: -1.4 dB, for a true
   * peak of -1. The curve is not the last thing to touch the signal. A shaper at
   * 4x filters its output on the way back down, and the filter rings past the
   * curve, by up to 4% on the worst this graph can be asked for (#2229,
   * tools/audio-meter `scene:everything`).
   */
  PEAK: 0.85,
  /**
   * Input range the curve covers, as a multiple of full scale.
   *
   * A WaveShaperNode clamps its input to ±1 before looking the curve up, so
   * the curve has to be driven through a pre-gain of 1/RANGE for anything
   * above full scale to be shaped rather than flattened. 3 is comfortably
   * past the 1.85 worst case measured above.
   */
  RANGE: 3,
  /** Samples in the curve. Odd, so the midpoint is exactly zero. */
  POINTS: 8193,
} as const;

/**
 * The soft-clip curve, as a pure function of level — exported so the shape can
 * be asserted directly rather than inferred from node settings.
 *
 * Identity below the knee; above it, a tanh bend whose slope is continuous at
 * the knee (so there is no audible corner where limiting begins) and whose
 * asymptote is exactly PEAK.
 */
export function ceilingShape(level: number): number {
  const sign = level < 0 ? -1 : 1;
  const magnitude = Math.abs(level);
  if (magnitude <= CEILING.KNEE) return level;
  const span = CEILING.PEAK - CEILING.KNEE;
  return sign * (CEILING.KNEE + span * Math.tanh((magnitude - CEILING.KNEE) / span));
}

/** The curve as a WaveShaperNode wants it: POINTS samples over [-RANGE, RANGE]. */
export function ceilingCurve(): Float32Array<ArrayBuffer> {
  // Allocated over an explicit ArrayBuffer: the default Float32Array type
  // admits a SharedArrayBuffer and `WaveShaperNode.curve` does not.
  const curve = new Float32Array(new ArrayBuffer(CEILING.POINTS * 4));
  const last = CEILING.POINTS - 1;
  for (let i = 0; i <= last; i++) {
    curve[i] = ceilingShape(((i / last) * 2 - 1) * CEILING.RANGE);
  }
  return curve;
}

/**
 * How far the contact bus comes down for what it is carrying (#663).
 *
 * §12 caps the simultaneous contact voices and says why: "beyond this the low
 * band turns to mud and nothing is legible". What it never said is what happens
 * to the *level* on the way there, and the answer was nothing at all — the
 * voices simply summed, and seven of them peaked at +1.7 dBFS, which is a mix
 * that exists only to be bent back by the output ceiling. A soft-clip is a
 * hearing-safety net, not a mixing desk, and a mix that lives inside its knee
 * has spent its dynamic range before the exposure strike gets there.
 *
 * So the bus holds roughly constant *power* as voices arrive rather than
 * constant amplitude per voice: 1/sqrt(load), which is the sum law for sources
 * that are not in phase with each other. One contact is untouched, so the
 * reference the per-voice levels were chosen against does not move, and a full
 * bus sounding without a break costs 9 dB, which is what it adds.
 *
 * **The load is power and not a head count** (#2229). A thump sounds for a
 * quarter of its period and a ghost fades to nothing, and charging each as a
 * full voice turned a live contact down 9 dB under eight echoes of things that
 * had left. `ContactVoice.load` says what each one really costs.
 *
 * **Every voice scales together**, so nothing about which contact is louder
 * than which changes, and §3's tier levels keep saying exactly what they said.
 * A crowded ocean is quieter per contact, which is also true of a crowded
 * ocean. What it is not allowed to be is louder in total than the mix has room
 * for, because that buries the one contact the player needed under the six
 * they did not.
 */
export function crowdGain(load: number): number {
  return load <= 1 ? 1 : 1 / Math.sqrt(load);
}

/**
 * The self bus's low cut, Hz — docs/audio-direction.md §4 and §11 (#663).
 *
 * Everything below roughly 60 Hz is inaudible on a phone speaker and is not
 * free: the driver answers it with excursion, which comes back as
 * intermodulation across the bands that carry information. Measured before
 * this filter existed, the self bed was 93-98% sub-60 Hz in every one of §4's
 * four SIG bands (tools/audio-meter) — so the loudest continuous layer in the
 * mix was spending almost all of itself on the one octave the reporting device
 * could only distort. That is heard as a hum that gets harsher rather than
 * louder, which is exactly what #663 describes and exactly what a -1 dBTP
 * ceiling cannot help with.
 *
 * On the **self** bus and nowhere else. The contact bus keeps its bottom
 * octave because §11 pins the contact band at 40-160 Hz and a filter there
 * would delete information the mix exists to deliver. §4 reserves the low band
 * for a crush cue that does not exist yet, and this does not spend that
 * reservation: "the low band the hull already occupies" is the bed's own
 * 44-1,100 Hz, all of which passes. What is removed is below the plant's
 * fundamental, where nothing is authored and nothing is reserved.
 *
 * A gentle 12 dB/octave, not a brick wall: the fundamental is still *sent*,
 * about 6 dB down, and §4's "low harmonic" is meant to be felt on a system
 * that can reproduce it. The bed's own partials (selfVoice.ts TONE_PARTIALS)
 * are what make it audible on a system that cannot.
 */
export const SELF_LOW_CUT_HZ = 60;

/**
 * The low cut as a node — one definition, so the meter measures the bed
 * through the same filter the player hears it through.
 *
 * Butterworth, so nothing at the corner is lifted: a filter added to take
 * energy *out* of that region has no business adding any back. It did, for as
 * long as `Q` was written as a ratio (`noise.ts`, BUTTERWORTH_DB): 1.7 dB at
 * 88 Hz, on the loudest partial the plant has (#2229).
 */
export function createSelfLowCut(context: AudioContext): BiquadFilterNode {
  const filter = context.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = SELF_LOW_CUT_HZ;
  filter.Q.value = BUTTERWORTH_DB;
  return filter;
}

/**
 * Master, the headroom pre-gain and the output ceiling, wired to a destination.
 *
 * One definition, for the reason `createSelfLowCut` is one: the meter measures
 * the whole mix through the same three nodes the player hears it through, and
 * a second copy of this chain in the harness would be a second thing to keep
 * in step (#663).
 *
 * The pre-gain is not a level change: it scales master's output into the ±1 a
 * shaper reads its curve over, and the curve puts it back (see CEILING.RANGE).
 * Nothing here is audible until the mix passes the knee.
 */
export function createOutputChain(
  context: AudioContext,
  destination: AudioNode
): {
  master: GainNode;
  width: GainNode;
  ceiling: WaveShaperNode;
  speaker: SpeakerProfile;
} {
  const headroom = context.createGain();
  headroom.gain.value = 1 / CEILING.RANGE;
  const ceiling = context.createWaveShaper();
  ceiling.curve = ceilingCurve();
  ceiling.oversample = '4x';
  headroom.connect(ceiling).connect(destination);

  // §11's speaker profile sits after master and *before* the ceiling, so it
  // reshapes the whole mix and the ceiling still has the last word on peak —
  // a profile that could push the output past -1 dBTP would be answering #663
  // with the fault #661 fixed.
  const speaker = createSpeakerProfile(context, headroom);

  // §11's mono mode, made on the finished mix. A node told to be one channel
  // sums whatever reaches it, so a sound with width and no position — the
  // water's two sides, a partial's tail — is folded here along with anything
  // written after this, where asking each of them to fold itself is a list
  // somebody will forget to add to (#1329, #2229).
  const width = context.createGain();
  width.channelCountMode = 'explicit';
  width.channelInterpretation = 'speakers';
  width.channelCount = 2;
  width.connect(speaker.input);

  const master = context.createGain();
  master.gain.value = MASTER_GAIN;
  master.connect(width);
  return { master, width, ceiling, speaker };
}

/** Decibels to linear gain — the settings screen speaks dB, the graph gain. */
export function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

/**
 * SPEC — docs/audio-direction.md §11: "Contacts may be boosted to +12 dB above
 * the reference mix." The one bus a user trim may take above unity, and the
 * cap that keeps the boost from spending more than the headroom §12 reserves.
 */
export const CONTACT_BOOST_MAX_DB = 12;

/** The buses a user volume trim exists for. Master is separate. */
export type TrimBus = 'music' | 'world' | 'contact' | 'speech' | 'self' | 'ui';

/**
 * One authored line, reduced to what the mix needs — docs/audio-direction.md
 * §13. The register picks the hail's material and the speaker signs it; the
 * text's length is the bed's duration and nothing else about the text is
 * read. The words are the log's.
 */
export interface SpeechLine {
  voice: MissionVoice;
  speakerId: MissionSpeaker;
  text: string;
}

/** Seconds a match takes to go quiet on the way out of it. */
export const LEAVE_S = 0.3;

/** How the ramp of a user volume change is smoothed, in seconds. */
const TRIM_RAMP_S = 0.03;

/** A sound still to land, as `ContactMixer.follow` wants to hold it: by where it stands. */
function comingAt(panner: StereoPannerNode): Coming {
  return {
    aim: (pan, now) => panner.pan.setTargetAtTime(pan, now, 0.02),
    drop: () => panner.disconnect(),
  };
}

export interface AudioBuses {
  music: GainNode;
  world: GainNode;
  contact: GainNode;
  speech: GainNode;
  self: GainNode;
  ui: GainNode;
  master: GainNode;
}

export type AudioEngineState = 'idle' | 'running' | 'suspended' | 'unsupported';

export class AudioEngine {
  private context: AudioContext | null = null;
  private buses: AudioBuses | null = null;
  private ceiling: WaveShaperNode | null = null;
  /** What the chain last asked of the score, so a change knows which way it goes. */
  private scoreChain = 1;
  /** The same, for the contact bus. */
  private contactChain = 1;

  readonly voices = new VoiceAllocator(MAX_CONTACT_VOICES);
  private mixer: ContactMixer | null = null;
  /** §8's timbre families, off by default (#731). Buffered like the volumes. */
  private contactTimbre = false;
  /** §12's interface cues, off by default (#1600). The gate holds the setting. */
  private readonly cues = new InterfaceCueGate();
  private selfMixer: SelfMixer | null = null;
  private selfBed: SelfBed | null = null;
  private sourBed: SourBed | null = null;
  private stirBed: StirBed | null = null;
  private stormBed: StormBed | null = null;
  private toneBed: ToneBed | null = null;
  private markBed: MarkBed | null = null;
  private pendingMarks: Map<EchoMarkKind, number> | null = null;
  /** The water itself, by biome (§9). Built and driven beside the tuned bed. */
  private waterBed: WaterBed | null = null;
  /** The ground a mission is about to lose, groaning (§9). */
  private complaintBed: ComplaintBed | null = null;
  private pendingComplaint: ComplaintLevel | null | undefined = undefined;
  /**
   * Whether the ground was failing when it was last told of. Not the groan's own level, which
   * goes with the picture: a face that has gone is no less gone under the result.
   */
  private groundFailing = false;
  private tunedBed: TunedBed | null = null;
  private pendingTuned: TunedInputs | null = null;
  /** The last mix the tuned bed was driven to — the harness's "does it ring". */
  private lastTuned: TunedMix | null = null;
  /** What `lastTuned` was mixed from, so a release can narrow it (#1332). */
  private lastTunedInputs: TunedInputs | null = null;
  private pendingSelf: SelfAudioFrame | null = null;
  /** §10's score, on the music bus. Silent until the first own-force frame. */
  private score: Score | null = null;
  /**
   * Lines spoken since the last tick, each with the whisper rule as it stood
   * when the line arrived. Buffered like everything else so the hail is built
   * inside the measured tick — and so a line can never be heard *before* its
   * beat: a `say` arrives on the room's Echo cadence and sounds on the next
   * one, which is the same alignment a contact gets (§12).
   */
  private pendingSpeech: Array<SpeechLine & { whisper: boolean }> = [];
  /** Audio-clock time the current line stops occupying the speech rung. */
  private speechUntil = 0;
  /** Lines actually hailed this session — the harness's "did it sound". */
  private speechFired = 0;
  /**
   * The most recent contact picture, held until the tick consumes it.
   *
   * Buffered rather than applied on arrival so the mixing cost lands inside
   * the measured tick and counts against AUDIO_BUDGET_MS. A frame that
   * arrives twice before a tick is simply superseded — the newer one is
   * strictly better information.
   */
  private pendingFrame: ContactAudioFrame | null = null;
  private spatialisation: Spatialisation = 'stereo';

  /**
   * User volume, held here and applied when the graph builds — the graph is
   * lazy (see `start`), and settings load before the first gesture.
   *
   * These are *trim* nodes beside the ducking chain, never the bus gains
   * themselves: `onEchoTick` writes `contact.gain` and `music.gain` every tick
   * (the Precedence Law), and the self mixer owns `world.gain` (§4 own-noise
   * attenuation). A user slider on those nodes would silently fight the law.
   */
  private masterVolume = 1;
  private busTrims: Record<TrimBus, number> = {
    music: 1,
    world: 1,
    contact: 1,
    speech: 1,
    self: 1,
    ui: 1,
  };
  private trimNodes: Record<TrimBus, GainNode> | null = null;

  /** Rolling worst-case cost of a tick's audio work, against AUDIO_BUDGET_MS. */
  private worstTickMs = 0;
  /**
   * Cost of the most recent tick.
   *
   * Reported alongside the worst case because the two answer different
   * questions: a budget blown only on the tick that *builds* voices is a
   * different problem from one blown every tick, and the worst-case figure
   * alone cannot tell them apart.
   */
  private lastTickMs = 0;
  /** New voices built on the most recent tick. */
  private lastTickBuilt = 0;
  private detachLifecycle: (() => void) | null = null;
  private speaker: SpeakerProfile | null = null;
  /** Where the finished mix is folded to one channel — see `createOutputChain`. */
  private width: GainNode | null = null;
  /**
   * §11's speaker profile, held here and applied when the graph builds — the
   * graph is lazy, and settings load before the first gesture, exactly as the
   * volumes above do.
   */
  private speakerProfile = false;

  /**
   * `'port'` is the shell's engine: the same buses, trims and output, and none
   * of the match's layers behind them. The port plays one bed of its own on the
   * music bus, and building the rest of the mix to stand silent under it cost more
   * than twice what the music did (#2229).
   */
  constructor(private readonly role: 'match' | 'port' = 'match') {}

  /**
   * Running, or one of the ways of not being. Only `running` is said of a
   * context that runs: iOS has a state of its own for one a phone call took,
   * and reading everything unfamiliar as fine is how it stayed taken (#2229).
   */
  get state(): AudioEngineState {
    if (this.context === null) return 'idle';
    if (this.context.state === 'running') return 'running';
    return this.context.state === 'closed' ? 'unsupported' : 'suspended';
  }

  get worstTickCostMs(): number {
    return this.worstTickMs;
  }

  get lastTickCostMs(): number {
    return this.lastTickMs;
  }

  get lastTickVoicesBuilt(): number {
    return this.lastTickBuilt;
  }

  /** The bus graph, once started. Exposed so voice sources can attach. */
  get graph(): AudioBuses | null {
    return this.buses;
  }

  get audioContext(): AudioContext | null {
    return this.context;
  }

  /**
   * The output ceiling, once started — the last node before the device.
   *
   * Exposed so the harness can assert the graph actually holds §12's true-peak
   * target, which is otherwise only observable by listening to a clipped mix.
   */
  get outputCeiling(): WaveShaperNode | null {
    return this.ceiling;
  }

  /**
   * Build the graph. Safe to call repeatedly; only the first call does work.
   *
   * Browsers refuse to start an AudioContext without a user gesture, so this
   * is called from the first real input rather than at mount — see `unlock`.
   */
  start(): void {
    if (this.context !== null) return;
    const Ctor: typeof AudioContext | undefined =
      typeof window !== 'undefined'
        ? (window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
        : undefined;
    if (Ctor === undefined) return;

    const context = new Ctor();
    this.context = context;

    // The output ceiling stands between master and the device, so every bus,
    // every trim and every one-shot is behind it — including the ones added
    // after this was written.
    const { master, width, ceiling, speaker } = createOutputChain(context, context.destination);
    this.ceiling = ceiling;
    this.speaker = speaker;
    this.width = width;
    width.channelCount = this.spatialisation === 'mono' ? 1 : 2;
    speaker.set(this.speakerProfile, context.currentTime);
    master.gain.value = MASTER_GAIN * this.masterVolume;

    const make = (): GainNode => {
      const bus = context.createGain();
      bus.gain.value = 1;
      return bus;
    };

    const music = make();
    const world = make();
    const contact = make();
    const speech = make();
    const self = make();
    const ui = make();

    // User volume, one trim per bus, buffered values applied at build time.
    // Each sits after the bus gain the Precedence Law writes, so turning the
    // score up cannot undo the dip under a contact.
    const trim = (bus: TrimBus): GainNode => {
      const node = context.createGain();
      node.gain.value = this.busTrims[bus];
      node.connect(master);
      return node;
    };
    this.trimNodes = {
      music: trim('music'),
      world: trim('world'),
      contact: trim('contact'),
      speech: trim('speech'),
      self: trim('self'),
      ui: trim('ui'),
    };

    music.connect(this.trimNodes.music);
    world.connect(this.trimNodes.world);
    contact.connect(this.trimNodes.contact);
    // Speech has a trim like the rest and can be taken to zero with nothing
    // lost: the log is the caption (§13). Its bus gain belongs to the
    // Precedence Law, written on the tick below, exactly as contact's does.
    speech.connect(this.trimNodes.speech);
    // The self bus alone is low-cut before its trim, so the bed, the Lid and
    // every self one-shot are behind it — including the ones added after this
    // was written, which is the same argument the output ceiling makes.
    const selfLowCut = createSelfLowCut(context);
    self.connect(selfLowCut).connect(this.trimNodes.self);
    ui.connect(this.trimNodes.ui);

    this.buses = { music, world, contact, speech, self, ui, master };
    const { world: worldTrim } = this.trimNodes;
    // Built here, at the unlock gesture, so the first contact of a match does
    // not pay for eight seconds of noise inside a 1 ms tick.
    ensureNoiseBuffer(context);
    this.attachLifecycle();
    if (this.role === 'port') return;
    // For the same reason, and it is filtered as well: it is what every tail is made of (§9).
    ensureTailNoise(context);

    this.mixer = new ContactMixer(
      this.voices,
      () => {
        this.lastTickBuilt++;
        return new ContactVoice(context, contact);
      },
      (at, pan, level) => comingAt(playLockTone(context, contact, at, pan, level))
    );

    // The self bus carries both the continuous bed and the one-shots, so the
    // Precedence Law can duck everything below it from a single place.
    // Residue rides the world bus, not the contact bus: it is the environment
    // remembering, not a detection, and §4's own-noise attenuation should make
    // a loud player deaf to the past exactly as it does to the present.
    this.markBed = new MarkBed(context, world);
    // Tuned water rides the world bus beside the residue, for the same reason
    // residue does: it is the ocean, so §4's own-noise attenuation should make
    // a loud player deaf to the crystal exactly as it does to the past.
    this.tunedBed = new TunedBed(context, world);
    // And the water both of them stand in, which is what the bus is *for*: §4
    // opens it when the player goes quiet, and there has to be something there.
    this.waterBed = new WaterBed(context, world);
    // Into the world's trim and past the world's gain. It is the ground's voice and
    // the player's World slider is over it, but §4's own noise and §13's duck are
    // both written on the bus, and together they are 18 dB off the one warning that
    // a mission is about to end.
    this.complaintBed = new ComplaintBed(context, worldTrim);

    // The score is built here with every gain at zero and nothing started, and
    // begins on the first own-force frame — which the port's engine never
    // receives, so the shell keeps its own piece (§10, "The score").
    this.score = new Score(context, music);

    const bed = new SelfBed(context, self);
    this.selfBed = bed;
    // A second bed on the same bus rather than a mode of the first: a hull can
    // be silent and souring at once, and folding them together would make
    // whichever fact was quieter inaudible.
    const sour = new SourBed(context, self);
    this.sourBed = sour;
    const stir = new StirBed(context, self);
    this.stirBed = stir;
    const storm = new StormBed(context, self);
    this.stormBed = storm;
    const tone = new ToneBed(context, self);
    this.toneBed = tone;
    this.selfMixer = new SelfMixer({
      bed: (mix, now) => bed.update(mix, now),
      sour: (mix, now) => sour.update(mix, now),
      sourBite: (at) => playSourBite(context, self, at),
      stir: (mix, pan, news, now) => stir.update(mix, this.heardPan(pan), news, now),
      storm: (mix, pan, news, now) => storm.update(mix, this.heardPan(pan), news, now),
      // Through the hull that is over it, or through the water like any weather.
      eruption: (at, { pan, near, caught }, level) =>
        playEruption(
          context,
          caught ? self : world,
          at,
          this.heardPan(pan),
          caught ? 1 : near,
          level
        ),
      world: (gain, now, rampS) => world.gain.setTargetAtTime(gain, now, rampS),
      transmit: (at) => playPingTransmit(context, self, at),
      routinePing: (at) => playRoutinePing(context, self, at),
      ret: (at, pan, near, contactId) => {
        const echo = playPingReturn(context, self, at, this.heardPan(pan), near);
        if (contactId !== undefined) this.mixer?.follow(contactId, at, comingAt(echo));
      },
      ownGuns: (at, guns) => playOwnGuns(context, self, at, guns),
      exposure: (at, pan, level) => playExposure(context, self, at, this.heardPan(pan), level),
      breakSilence: (at) => playBreakSilence(context, self, at),
      underFire: (at) => playUnderFire(context, self, at),
      // Into the world's trim and past the world's gain. It is the water's voice and
      // the player's world slider is over it, but §4's own noise and §13's duck are
      // both written on the bus, and together they are 18 dB on the one warning §5
      // promises is never buried.
      sounderCall: (at) => playSounderCall(context, worldTrim, at),
      loss: (at) => playLoss(context, self, at),
      bang: (at, { pan, near }) => playBang(context, self, at, this.heardPan(pan), near),
      bell: (at, { pan, near }, stroke) =>
        playBell(context, self, at, { pan: this.heardPan(pan), near }, stroke),
      tone: (gain, stop, now, interval) => tone.update(gain, stop, now, interval),
      reply: (at, interval) => playReply(context, self, at, interval),
      crossing: (at) => playCrossing(context, self, at),
      // The interface's own voice, the ui bus's first producer. The other is
      // `interfaceCue` below, which answers a click rather than the tick.
      notice: (at, lift) => playNotice(context, ui, at, lift),
    });
    this.mixer.setSpatialisation(this.spatialisation);
    this.mixer.setTimbre(this.contactTimbre);
  }

  /**
   * Open the device, or open it again. `unlock.ts` says when it is asked.
   *
   * Autoplay policy blocks a context created without a gesture, and a game
   * whose primary channel is audio cannot afford the player hunting for a mute
   * button that is really a "start" button.
   *
   * A browser that will not open it yet may leave this pending rather than
   * refuse, so a caller with something to do once it is open looks at `state`.
   */
  async unlock(): Promise<void> {
    this.start();
    if (this.context === null) return;
    if (this.context.state !== 'running' && this.context.state !== 'closed') {
      try {
        await this.context.resume();
      } catch {
        // A refused resume leaves the game playable in silence, which is a
        // degraded experience but not a broken one (docs/ui-ux.md §11 makes
        // full playability muted a requirement anyway).
      }
    }
  }

  /**
   * An unfocused tab that keeps emitting contact voices is a nuisance rather
   * than a feature (§12). State is held, not torn down, so refocusing
   * resumes the same mix rather than restarting it.
   */
  private attachLifecycle(): void {
    if (typeof document === 'undefined') return;
    const onVisibility = () => {
      const context = this.context;
      if (context === null) return;
      if (document.hidden) void context.suspend().catch(() => {});
      else void context.resume().catch(() => {});
    };
    document.addEventListener('visibilitychange', onVisibility);
    this.detachLifecycle = () => document.removeEventListener('visibilitychange', onVisibility);
  }

  /**
   * Per-Echo-tick work: apply whatever the snapshot brought.
   *
   * Called on the 5 Hz snapshot rather than per frame, because a contact's
   * *state* is aligned to the tick it actually arrives on — anything smoother
   * would imply knowledge the server did not send (§12). A family's own event
   * train is not state and is not on this clock: `ContactVoice` places it
   * ahead on the audio clock, per §12's scaffold status (#731).
   */
  onEchoTick(): void {
    const started = performance.now();

    this.lastTickBuilt = 0;
    if (this.context?.state !== 'running') {
      this.dropPending();
      return;
    }
    const mixer = this.mixer;
    const frame = this.pendingFrame;
    this.pendingFrame = null;
    if (mixer !== null && frame !== null && this.context !== null) {
      mixer.update(frame, this.context.currentTime);
    }

    const markBed = this.markBed;
    const marks = this.pendingMarks;
    this.pendingMarks = null;
    if (markBed !== null && marks !== null && this.context !== null) {
      markBed.update(marks, this.context.currentTime);
    }

    // The ground before the water, which has no works in it where the ground is failing.
    const complaint = this.pendingComplaint;
    this.pendingComplaint = undefined;
    if (complaint !== undefined && this.context !== null) {
      this.groundFailing = complaint !== null;
      this.complaintBed?.update(complaint, this.context.currentTime);
    }

    const tunedBed = this.tunedBed;
    const tuned = this.pendingTuned;
    this.pendingTuned = null;
    if (tunedBed !== null && tuned !== null && this.context !== null) {
      this.driveTuned(tunedBed, tuned, this.context.currentTime);
    }

    const selfMixer = this.selfMixer;
    const selfFrame = this.pendingSelf;
    this.pendingSelf = null;
    if (selfMixer !== null && selfFrame !== null && this.context !== null) {
      selfMixer.update(selfFrame, this.context.currentTime);
      mixer?.setOpen(selfMixer.isOpen(this.context.currentTime));
      // The same two facts the self bed reads, off the same mixer, so the score
      // and the bed are in the same band, save under a held tone (§4).
      this.score?.update(
        scoreMixFor(selfMixer.heardSig, selfMixer.heardSilent),
        this.context.currentTime
      );
    }

    // Lines, hailed on the tick they were drained on rather than at the
    // *next* tick time: the buffering above already put them on the Echo
    // cadence, and a further 200 ms would open a gap between the log row and
    // the sound that §13 says are one event.
    this.hailPending();

    // The rest of the chain. Written every tick rather than only when a self
    // frame arrived, because a line's start and end — and a contact's — are
    // events of those buses and not of that one.
    this.writeChain();

    const cost = performance.now() - started;
    this.lastTickMs = cost;
    if (cost > this.worstTickMs) this.worstTickMs = cost;
  }

  /**
   * Let go of everything a tick would have voiced, unheard.
   *
   * A hidden tab suspends the context and holds its state (§12), and the
   * snapshots keep coming. The clock they would be placed on is stopped, so
   * everything placed on it lands on one instant: a player who looked away for
   * five minutes came back to every strike, blow and line of those minutes at
   * once (#2229). What is *state* is described again by the next snapshot, and
   * what was an event is in the log, which is where §11 says to find it. The
   * same holds before the device has been unlocked at all.
   */
  private dropPending(): void {
    if (this.pendingSelf !== null) this.selfMixer?.miss(this.pendingSelf);
    if (this.pendingFrame !== null) {
      this.mixer?.miss(this.pendingFrame, this.context?.currentTime ?? 0);
    }
    this.pendingFrame = null;
    this.pendingMarks = null;
    this.pendingTuned = null;
    this.pendingComplaint = undefined;
    this.pendingSelf = null;
    this.pendingSpeech = [];
  }

  /**
   * The rest of the chain. `world` is still set *by* the self mixer, because
   * it also carries §4's own-noise attenuation, but it is written from here
   * like the others so every bus on the chain moves on the same tick.
   *
   * Three independent claims, and the rung written is the loudest of them. A
   * line still being read ducks the score on its own; an own cue is the self
   * mixer's; and a contact that has just arrived is the contact mixer's
   * (`ContactMixer.rungAt`).
   *
   * `releasePicture` writes it too: with every voice let go there is no news,
   * and the rung lifts with them, as it does on a frame that leaves every
   * contact out (#1326).
   */
  private writeChain(): void {
    const buses = this.buses;
    const context = this.context;
    if (buses === null || context === null) return;
    const now = context.currentTime;
    const selfMixer = this.selfMixer;
    const speaking: BusRung | null = now < this.speechUntil ? 'speech' : null;
    const contact = this.mixer?.rungAt(now) ?? null;
    const own = selfMixer?.rungAt(now) ?? null;
    const rung = louderRung(louderRung(own, speaking), contact);
    // The world bus takes the contact rung but never the speech one: §13 puts
    // the world's cell under a line at 1 deliberately, and `applyChain` says
    // why folding it in would be wrong.
    selfMixer?.applyChain(contact, now, this.mixer?.arrivedAt);
    // The water gives a voice room by itself, and the bus it is on does not (§13).
    this.waterBed?.giveWay(speaking !== null, now);
    // The bed is on the self bus and is not the self bus: §13 leaves the bus
    // alone so the strike and the ping can ride it, and the bed is what they
    // have to be heard over.
    // A held tone is in the plant's place, and has to be heard over for the same reason.
    const under = own === 'self-exposure' ? BED_UNDER.EXPOSURE : own !== null ? BED_UNDER.CUE : 1;
    this.selfBed?.giveWay(under, now);
    this.toneBed?.giveWay(under, now);
    // Two independent claims on the contact bus, and they multiply: what the
    // Precedence Law says should be quiet right now, and how much of the bus
    // the voices currently on it are entitled to between them. Same shape as
    // the world bus's pair in selfMixer, and for the same reason — a bus
    // written by whichever rule ran last is a bus with a bug in it.
    // The Sounder's call is not a cue of the player's own, and no arrival is part of it.
    const load = this.mixer?.loadAt(now, own !== null && own !== 'world') ?? 0;
    const contacts = duckFor('contact', rung) * crowdGain(load);
    // Down at once and up slowly. On one slow ramp both ways the bus was still
    // open to the level of one voice while eight of them arrived on it.
    buses.contact.gain.setTargetAtTime(contacts, now, contacts < this.contactChain ? 0.02 : 0.15);
    this.contactChain = contacts;
    buses.speech.gain.setTargetAtTime(duckFor('speech', rung), now, 0.15);
    const score = duckFor('music', rung);
    if (score !== this.scoreChain) {
      const ramp = score < this.scoreChain ? SCORE_DUCK.ATTACK_S : SCORE_DUCK.RELEASE_S;
      buses.music.gain.setTargetAtTime(score, now, ramp);
      this.scoreChain = score;
    }
  }

  /**
   * Hand the mix the contact picture resolved on this tick.
   *
   * Separate from `onEchoTick` so the caller cannot accidentally mix on a
   * frame boundary: this only records, and the tick applies.
   */
  applyContacts(frame: ContactAudioFrame): void {
    this.pendingFrame = frame;
  }

  /**
   * The picture is gone: the match ended, or the signal dropped (#1326).
   *
   * A voice stops only on a frame, and the mix hears frames only on a snapshot,
   * so every voice held its last level under the result card or the reconnect
   * overlay, long after the ghosts it mirrors had faded off the chart. An empty
   * picture fades every voice out as a frame without its contact would, lets go
   * of the echoes and locks still to land, lifts the contact duck with them, and
   * starts the residue beds on their slow §6 fade. The deciding tick's snapshot
   * can follow a result,
   * so the shell lets that one go as well; a reconnection's first snapshot
   * brings back whatever the chart still tracks.
   *
   * The plant and the score go with it. Both follow the fleet's SIG, and no
   * snapshot is coming to say what that is: a bed holding "full plant" under
   * the result card, or through a dropped signal, is the mix sounding surer than
   * the server is (§1). They wind down, and the water is what is left.
   *
   * All but the crystal's reply to a tone that was finished on the deciding tick, which is
   * handed over before this is called (§3): the hold is what decided the mission (#2465).
   *
   * And so does failing ground, which the result has already said the end of
   * (#2232). Told again on the next snapshot, it comes back with a signal.
   *
   * The tuned bed is not let go, only narrowed (#1332). The crystal and the
   * player's own corridor are true with nothing ticking, so they keep
   * sounding; a corridor read off tracked Spires is dropped, because its
   * tracks fade off the chart and the bed may say no more than the chart.
   */
  releasePicture(): void {
    this.pendingFrame = null;
    this.pendingMarks = null;
    const tuned = this.pendingTuned ?? this.lastTunedInputs;
    this.pendingTuned = null;
    this.pendingComplaint = undefined;
    const context = this.context;
    if (context === null) return;
    this.mixer?.letGo(context.currentTime);
    this.complaintBed?.update(null, context.currentTime);
    // Unheard behind a hidden tab, as a tick would be (`dropPending`).
    const deciding = context.state === 'running' ? this.pendingSelf : null;
    this.pendingSelf = null;
    this.selfMixer?.letGo(deciding, context.currentTime);
    this.selfBed?.windDown(context.currentTime, WIND_DOWN_S);
    this.sourBed?.update({ gain: 0, rateHz: 0, bleeding: false }, context.currentTime);
    this.stirBed?.update(stirMixFor(undefined), 0, false, context.currentTime);
    this.stormBed?.update(stormMixFor(undefined), 0, false, context.currentTime);
    this.toneBed?.update(0, 'held', context.currentTime);
    this.score?.windDown(context.currentTime, WIND_DOWN_S);
    this.markBed?.update(new Map(), context.currentTime);
    if (this.tunedBed !== null && tuned !== null) {
      this.driveTuned(
        this.tunedBed,
        { ...tuned, corridor: tuned.ownCorridor },
        context.currentTime
      );
    }
    this.writeChain();
  }

  /** Move the tuned bed to `inputs`, and remember both for the probe and a release. */
  private driveTuned(tunedBed: TunedBed, inputs: TunedInputs, now: number): void {
    const resolved = tunedMixFor(inputs);
    const mix = { ...resolved, corridorPan: this.heardPan(resolved.corridorPan) };
    this.lastTunedInputs = inputs;
    this.lastTuned = mix;
    tunedBed.update(mix, now);
    // No works run where the ground is failing: "a sector that goes quiet is a sector that
    // has been sealed" (docs/habitats.md §3). They are in the rock's own register, and its
    // groan would be 3 dB less clear for them to a force running silent.
    const region = this.groundFailing ? { ...inputs.region, works: 0 } : inputs.region;
    this.waterBed?.update(waterMixFor(inputs.shares), region, now);
  }

  /** Hand the mix the residue the player can currently read (§6). */
  applyMarks(intensityByKind: Map<EchoMarkKind, number>): void {
    this.pendingMarks = intensityByKind;
  }

  /**
   * Hand the mix how far gone the mission's ground is, or null where none is
   * failing (§9). Said on every tick, like the rest of the picture, so that a
   * mix that let go of it for a lost signal or a hidden tab is told again.
   */
  applyComplaint(level: ComplaintLevel | null): void {
    this.pendingComplaint = level;
  }

  /** What the ground is heard at, or null while it holds. */
  get complaintLevel(): ComplaintLevel | null {
    return this.complaintBed?.level ?? null;
  }

  /** Hand the mix what is true of the player's own force on this tick. */
  applySelf(frame: SelfAudioFrame): void {
    this.pendingSelf = frame;
  }

  /** Hand the mix the water the player is in, and the interval standing in it (§9). */
  applyTuned(inputs: TunedInputs): void {
    this.pendingTuned = inputs;
  }

  /** What the tuned bed is currently ringing, or null before the first tick. */
  get tunedMix(): TunedMix | null {
    return this.lastTuned;
  }

  /**
   * Hail a line on the next tick — docs/audio-direction.md §13.
   *
   * `whisper` is the caller's reading of the silence order and Silent
   * Running *as the line arrived*, and it rides the line rather than the
   * engine so a line spoken under the order and one spoken after it lifts
   * are each hailed as they were. Nothing here is inferred: the line is
   * authored mission data the room already sent, and the mix adds no fact
   * to it.
   */
  say(line: SpeechLine, whisper: boolean): void {
    this.pendingSpeech.push({
      voice: line.voice,
      speakerId: line.speakerId,
      text: line.text,
      whisper,
    });
  }

  /**
   * Hail a queued line now, off the Echo cadence (#1333).
   *
   * For a line no snapshot will follow: the room stops stepping once a match
   * is over, so the deciding tick's line reaches the client after that tick's
   * snapshot and would otherwise wait for one that never comes, while its log
   * row sits under the result card. Hailed on arrival it is still one event
   * with its row (§13); the chain is rewritten so the rung holds for it. Behind a
   * hidden tab it is let go, as a tick's would be (`dropPending`).
   */
  hailNow(): void {
    if (this.context?.state !== 'running') {
      this.pendingSpeech = [];
      return;
    }
    this.hailPending();
    this.writeChain();
  }

  /**
   * Forget the last run: every line not yet hailed (#1333), and every hull it
   * remembers being hit.
   *
   * A rematch is a new run, and a line queued in the last one would otherwise be
   * hailed by the rematch's first tick, under a log the shell has just cleared.
   * An engagement is timed in server ticks, and the rematch's start again from
   * nothing, so a hull carrying a recycled id had its first knock swallowed as
   * the tail of a fight from the match before (#2229).
   */
  forgetRun(): void {
    this.pendingSpeech = [];
    this.pendingSelf = null;
    this.selfMixer?.reset();
  }

  /** Hail every queued line now, holding the speech rung for the longest. */
  private hailPending(): void {
    const buses = this.buses;
    if (buses !== null && this.context !== null && this.pendingSpeech.length > 0) {
      const now = this.context.currentTime;
      for (const line of this.pendingSpeech) {
        const readingS = readingSeconds(line.text, line.whisper);
        const occupied = playHail(this.context, buses.speech, line, now, {
          whisper: line.whisper,
          readingS,
        });
        // Two lines on one tick overlap rather than queue — the log shows
        // both rows at once too — and the rung is held for whichever runs
        // longer.
        this.speechUntil = Math.max(this.speechUntil, now + occupied);
        this.speechFired++;
      }
      this.pendingSpeech = [];
      // What stands back for a voice stands up again when it is done, and after a result
      // or a lost signal there is no tick to see to it. The bell is told which line it is
      // for and does not ask the clock: a browser can say a sound has ended a block
      // before its own clock is there, and by that clock the line would still be up.
      const until = this.speechUntil;
      atAudioTime(this.context, until, () => {
        if (this.speechUntil === until) this.speechUntil = 0;
        this.writeChain();
      });
    }
  }

  /** How many lines this session has hailed. */
  get speechCuesFired(): number {
    return this.speechFired;
  }

  /** How many of each cue of the player's own this session has played, by name. */
  get selfCuesFired(): Record<string, number> {
    return this.selfMixer?.firedCounts ?? {};
  }

  /** §4's band the score is playing, -1 running silent, null before it began. */
  get scoreBand(): number | null {
    return this.score?.playingBand ?? null;
  }

  /** Score partials queued and not yet ended — the harness's "is it composing". */
  get scorePartials(): number {
    return this.score?.scheduledPartials ?? 0;
  }

  /** Which rung of the Precedence Law is currently sounding, if any. */
  get activeRung(): string | null {
    return this.selfMixer?.rungAt(this.context?.currentTime ?? 0) ?? null;
  }

  get activeContactVoices(): number {
    return this.mixer?.activeCount ?? 0;
  }

  /**
   * Mono collapses every pan to centre (docs/audio-direction.md §11).
   *
   * Safe because bearing is never audio-only: it is in the contact log and on
   * the sonar scope, so mono costs the convenience of hearing where something
   * is, never the fact of it.
   *
   * Twice over: every voice with a position is placed in the middle, so it
   * keeps the level it was given, and the mix is then folded to one channel,
   * which is what reaches the sounds that have width instead.
   */
  setSpatialisation(mode: Spatialisation): void {
    this.spatialisation = mode;
    this.mixer?.setSpatialisation(mode);
    if (this.width !== null) this.width.channelCount = mode === 'mono' ? 1 : 2;
  }

  /**
   * A pan as the chosen mode renders it. The contact mixer applies the mode
   * itself; every other panned voice — the ping's returns, the exposure
   * strike, the tuned bed's corridor, a vent and a storm on a hull — passes
   * through here, so mono centres them too rather than leaving the one listener
   * who chose it hearing those off-centre (#1329). Read when the sound is
   * placed, so a toggle mid-match takes effect on the next strike and the next
   * Echo tick.
   */
  private heardPan(pan: number): number {
    return this.spatialisation === 'mono' ? 0 : pan;
  }

  get spatialisationMode(): Spatialisation {
    return this.spatialisation;
  }

  /**
   * Whether a classified contact is heard as what it is — §8's families, off
   * by default (#731, docs/audio-direction.md §8, docs/ui-ux.md §14).
   *
   * Buffered like the volumes, so the setting survives being written before
   * the first gesture has built a graph to write it to.
   *
   * Off costs a convenience and no information: the tier still sounds, still
   * pans, still reports range and freshness, and the class is on the mark and
   * in the log either way (§11's parity table). It is a toggle rather than a
   * build flag because §8's acceptance test is an ear on a device, and a
   * redesign that cannot be A/B'd on the device cannot be judged at all.
   */
  setContactTimbre(on: boolean): void {
    this.contactTimbre = on;
    this.mixer?.setTimbre(on);
  }

  get contactTimbreOn(): boolean {
    return this.contactTimbre;
  }

  /**
   * Whether the interface taps when an order paints its marker, a structure
   * is placed or a press is refused — docs/audio-direction.md §12, off by
   * default (#1600, docs/ui-ux.md §14). Off is the game §1 describes.
   */
  setInterfaceCues(on: boolean): void {
    this.cues.on = on;
  }

  get interfaceCuesOn(): boolean {
    return this.cues.on;
  }

  /**
   * One interface cue, now, on the ui bus.
   *
   * Played on arrival rather than on the Echo tick: it answers a click, not
   * the server, and §12 of ui-ux.md makes order feedback immediate and local.
   * Before the graph exists, or while its clock is stopped, a cue is dropped
   * rather than held: a tap that arrives late answers no click.
   */
  interfaceCue(cue: InterfaceCue): void {
    const context = this.context;
    const buses = this.buses;
    if (context?.state !== 'running' || buses === null) return;
    if (!this.cues.admit(cue, context.currentTime)) return;
    playInterfaceCue(context, buses.ui, context.currentTime, cue);
  }

  /**
   * User master volume, 0–1, composed under the fixed MASTER_GAIN so the
   * -18 LUFS / -1 dBTP targets remain the ceiling rather than the default.
   * Safe before `start()`: the value is held and applied when the graph builds.
   */
  setMasterVolume(volume: number): void {
    this.masterVolume = Math.min(1, Math.max(0, volume));
    const buses = this.buses;
    const context = this.context;
    if (buses !== null && context !== null) {
      buses.master.gain.setTargetAtTime(
        MASTER_GAIN * this.masterVolume,
        context.currentTime,
        TRIM_RAMP_S
      );
    }
  }

  /**
   * Turn §11's speaker profile on or off.
   *
   * Buffered like the volumes, so a player whose device asked for it does not
   * have to make a gesture before the setting takes.
   */
  setSpeakerProfile(on: boolean): void {
    this.speakerProfile = on;
    if (this.speaker !== null && this.context !== null) {
      this.speaker.set(on, this.context.currentTime);
    }
  }

  get speakerProfileOn(): boolean {
    return this.speakerProfile;
  }

  /**
   * User volume for one bus, as a linear gain. Every bus caps at unity except
   * contacts, which §11 allows up to +12 dB — information may be boosted,
   * atmosphere may only be turned down. Safe before `start()`.
   */
  setBusTrim(bus: TrimBus, gain: number): void {
    const cap = bus === 'contact' ? dbToGain(CONTACT_BOOST_MAX_DB) : 1;
    this.busTrims[bus] = Math.min(cap, Math.max(0, gain));
    const node = this.trimNodes?.[bus];
    if (node !== undefined && this.context !== null) {
      node.gain.setTargetAtTime(this.busTrims[bus], this.context.currentTime, TRIM_RAMP_S);
    }
  }

  get masterVolumeValue(): number {
    return this.masterVolume;
  }

  busTrim(bus: TrimBus): number {
    return this.busTrims[bus];
  }

  /**
   * The audio-clock time the next Echo tick's sounds should start at.
   *
   * Voices are scheduled onto the shared clock rather than fired immediately,
   * so a batch of contacts resolved on one tick sounds like one tick rather
   * than a ragged scatter across whatever frame each happened to be handled in.
   */
  nextTickTime(): number {
    const context = this.context;
    if (context === null) return 0;
    return context.currentTime + 1 / SIM.ECHO_HZ;
  }

  /**
   * Go out, then release the device — for a player leaving, where `destroy` is
   * for a page that is going away.
   *
   * Closing a context mid-note is a click, and every return to the port used to
   * end in one (#2229): `useMenuAudio` fades the port out on the way in, and the
   * way back was cut off at whatever sample it had got to.
   */
  async leave(): Promise<void> {
    const context = this.context;
    const master = this.buses?.master.gain;
    if (context !== null && master !== undefined && context.state === 'running') {
      const now = context.currentTime;
      master.cancelScheduledValues(now);
      master.setTargetAtTime(0, now, LEAVE_S / 5);
      await new Promise((resolve) => setTimeout(resolve, LEAVE_S * 1000));
    }
    await this.destroy();
  }

  /** Stop everything and release the device. */
  async destroy(): Promise<void> {
    this.detachLifecycle?.();
    this.detachLifecycle = null;
    // First, and synchronously: the score's timer would otherwise outlive a
    // `void destroy()` and queue phrases into a closing context.
    this.score?.stop(this.context?.currentTime ?? 0);
    this.score = null;
    this.mixer?.clear(this.context?.currentTime ?? 0);
    this.mixer = null;
    this.markBed?.stop(this.context?.currentTime ?? 0);
    this.markBed = null;
    this.pendingMarks = null;
    this.tunedBed?.stop(this.context?.currentTime ?? 0);
    this.tunedBed = null;
    this.waterBed?.stop(this.context?.currentTime ?? 0);
    this.waterBed = null;
    this.complaintBed?.stop(this.context?.currentTime ?? 0);
    this.complaintBed = null;
    this.pendingComplaint = undefined;
    this.pendingTuned = null;
    this.lastTuned = null;
    this.lastTunedInputs = null;
    this.selfBed?.stop(this.context?.currentTime ?? 0);
    this.selfBed = null;
    this.sourBed?.stop(this.context?.currentTime ?? 0);
    this.sourBed = null;
    this.stirBed?.stop(this.context?.currentTime ?? 0);
    this.stirBed = null;
    this.stormBed?.stop(this.context?.currentTime ?? 0);
    this.stormBed = null;
    this.toneBed?.stop(this.context?.currentTime ?? 0);
    this.toneBed = null;
    this.selfMixer?.reset();
    this.selfMixer = null;
    this.pendingSelf = null;
    this.pendingSpeech = [];
    this.speechUntil = 0;
    this.pendingFrame = null;
    this.voices.clear();
    const context = this.context;
    this.context = null;
    this.buses = null;
    this.ceiling = null;
    this.speaker = null;
    this.width = null;
    this.scoreChain = 1;
    this.contactChain = 1;
    this.trimNodes = null;
    if (context !== null) {
      try {
        await context.close();
      } catch {
        // Already closed, or never opened. Nothing to recover.
      }
    }
  }
}
