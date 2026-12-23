/**
 * The in-match score — docs/audio-direction.md §10, "The score" (#1599).
 *
 * §10's rules are the port's rules plus one input: "the score follows the
 * player's own SIG, which means the music swells when they are *exposed*, not
 * when they are winning". So this is the port's grammar — a pedal under 40 Hz,
 * cold partials above 800 Hz, onsets on the 200 ms grid, composed rather than
 * random — with §4's bands driving it. The bands and not the SIG number, so the
 * score, the self bed and the HUD label change on the same comparisons and the
 * music never moves without the plant moving under it.
 *
 * The swell is layers, not a fader. Every phrase is composed in four layers,
 * one per band, each with a level of its own; a band opens every layer at or
 * below it, and the tick does nothing but aim those. That is what keeps a
 * band change inside the Echo tick's budget — no node is built on the tick —
 * and what lets a rise be heard within a second rather than at the next phrase:
 * the notes of the higher layers are already in hand, on the clock and out of
 * the graph (`layer.ts`).
 *
 * Like the menu bed, the composition is pure and the Web Audio half only
 * renders it, so the band law and §9's demand to "leave the fifth alone" are
 * asserted by score.test.ts against data rather than promised in a comment.
 */

import { GRID_MS, MUSIC_BAND, PHRASE_MS, QUEUE_AHEAD_S, duePhrases, lcg } from './menuBed.ts';
import { Glass } from './glass.ts';
import { Layer } from './layer.ts';
import { SELF_BANDS, SILENT_MIX, bandFor } from './selfNoise.ts';

/** One layer per §4 band, in the bands' order. */
export const SCORE_LAYERS = SELF_BANDS.length;

/**
 * The partials, in Hz: the pentatonic on B flat, which is the one with C, D, F and
 * G in it and no A.
 *
 * §9 gives the Fields a tuned bed at 880, 1,100 and 1,320 Hz and says the score
 * "must leave the fifth alone". Every partial here sits at least
 * TUNED_CLEARANCE_CENTS from those three and their octaves, on every map: a
 * score that changed key where crystal begins would be a terrain readout. An A
 * would have been 880 or 1,760 Hz — the root or its octave, which would have fused
 * with the crystal rather than grinding against it, and a score the ear cannot
 * tell from the water is the same fault from the other side. Still no semitone,
 * which is the menu set's reason for a pentatonic.
 */
export const SCORE_PARTIALS_HZ = [
  932.3, 1046.5, 1174.7, 1396.9, 1568, 1864.7, 2093, 2349.3,
] as const;

/** How many of them the lowest layer may reach. It is the whole score at hull creak. */
export const LOWEST_REACH = 6;

/**
 * The sonorities, as places in the set above — §10, "The score" (#2229).
 *
 * A phrase used to draw every note from the whole reach of its layer, so all of
 * it was one sonority, and a quiet player had three notes for the length of a
 * match. Sonorities do not mend that alone. Any two pairs of three notes share one,
 * so a note is carried over nearly every change and held for up to half a minute, at
 * 1 kHz, which the ear stops hearing as music before it hears it as an ache.
 *
 * So the lowest layer has six, and each of these gives it two or three. No one of
 * them is the home of the others, and each has three or four that may follow it: with
 * fewer the way through them is a round.
 */
export const SCORE_SONORITIES = [
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 6],
  [1, 3, 5, 7],
  [2, 4, 6],
  [0, 4, 7],
  [0, 2, 6],
  [1, 5, 7],
] as const;

/** What may follow each: whatever shares none of its notes with it in the lowest layer. */
const MAY_FOLLOW = SCORE_SONORITIES.map((from: readonly number[]) =>
  SCORE_SONORITIES.map((_, i) => i).filter((i) =>
    (SCORE_SONORITIES[i] as readonly number[]).every(
      (place) => place >= LOWEST_REACH || !from.includes(place)
    )
  )
);

/** The way through them, from the start of the match, and what takes its next step. */
const way = [0];
const onward = lcg(326);

/**
 * Which sonority is the `nth` since the match began.
 *
 * One walk rather than an order drawn for each phrase, so that what a phrase opens
 * on follows from what the last one closed on. The same walk every launch. And never
 * straight back to where it has just been. Free to turn round, two of them take turns
 * for a minute and a half at a time.
 */
export function sonorityAt(nth: number): number {
  while (way.length <= nth) {
    const next = MAY_FOLLOW[way.at(-1)!]!.filter((sonority) => sonority !== way.at(-2));
    way.push(next[Math.floor(onward() * next.length)]!);
  }
  return way[nth]!;
}

/** How many a phrase passes through, and how far the change may stray from its place, in grid steps. */
export const SONORITIES_A_PHRASE = 4;
const STRAY_STEPS = 8;

/**
 * The steps at the end of a sonority that start nothing, and how far a note may
 * outlast it, milliseconds.
 *
 * One is heard to end before the next begins, which is how a change is heard. It
 * is also where the piece breathes: at hull creak there can be nothing to hear for
 * up to four seconds between two of them.
 */
export const REST_STEPS = 20;
export const OVERHANG_MS = 1000;

/**
 * The longest the lowest layer goes without starting a note, in grid steps: 4.4 s,
 * and the rest at the end of a sonority after it.
 *
 * It is the whole of the score at hull creak, and left to the draw alone it had
 * silences of up to 27 s in it, which nobody hears as rest (#2229).
 */
export const HOLE_STEPS = 22;

/** §10, "The score": how far every partial stays from the tuned bed, in cents. */
export const TUNED_CLEARANCE_CENTS = 60;

/**
 * The pedal — under the 40 Hz ceiling, a fraction apart so it beats, as the
 * port's does. A little lower than the port's, so the water's floor is not the
 * menu's floor carried in.
 *
 * Quiet, and deliberately so: #663 found the mix spending itself below 60 Hz on
 * the devices that cannot reproduce it, and the self bus is low-cut at 60 Hz for
 * that reason. The music bus is not, because §10 gives music this register, so
 * the restraint has to be in the level.
 *
 * §11's speaker profile does not carry it, by design (#1657). Its first
 * harmonic above the profile's 320 Hz keep is the 11th, which a quiet pedal
 * does not make. One loud enough to would be music between 320 and 800 Hz,
 * the register §10 keeps it out of. So under Silent Running a phone hears
 * the score fall silent rather than hold its breath.
 */
export const SCORE_PEDAL_HZ = [31.0, 31.3] as const;

/**
 * SPEC — docs/audio-direction.md §10, "The score": linear gain of the open
 * layers, by band, at −7, −5, −2.5 and 0 dB. The score swells by density, height
 * and level together.
 *
 * It was −6, −4, −2 and 0, and heard under the plant it sank as it swelled: the
 * score rose 7 dB from hull creak to full plant while the plant's own noise, in
 * the register it sounds in, rose 40. A partial that stood 35 dB clear of it at
 * SIG 10 stood 2 clear at SIG 80, so the music went away exactly when §10 says
 * it arrives (#2229). It may not simply follow the plant up, either: §10 has it
 * subordinate to information, so the loudest moment of the top band stays under
 * the thump of a contact arriving.
 */
export const LAYER_LEVEL = [0.447, 0.562, 0.75, 1] as const;

/** Linear gain of the pedal, by band. It rises with the layers, by less. */
export const PEDAL_LEVEL = [0.7, 0.8, 0.9, 1] as const;

/**
 * Per-layer composition: how often it speaks on the grid, how long a partial
 * lasts, and how much of the set it may reach. Each holds shorter than the one below
 * it, and the second and third reach a partial higher, so full plant is agitated
 * rather than merely louder.
 */
const LAYER_SHAPE = [
  { chance: 0.055, minMs: 3000, spanMs: 3000, reach: LOWEST_REACH },
  { chance: 0.048, minMs: 2400, spanMs: 2400, reach: 7 },
  { chance: 0.048, minMs: 1800, spanMs: 1800, reach: 8 },
  { chance: 0.06, minMs: 1200, spanMs: 1800, reach: 8 },
] as const;

/**
 * Ramps, as setTargetAtTime time constants: a swell arrives in about a second
 * and leaves over about three. Going silent uses §4's own crossfade, so the
 * score closes exactly as fast as the world opens.
 */
const RISE_S = 0.35;
const FALL_S = 1.0;
const SILENT_S = SILENT_MIX.RAMP_S / 3;

/** Ceiling on the whole score, linear, before the user's Music trim. TUNABLE: the top of the swell above. */
const SCORE_CEILING = 0.47;
/**
 * Each pedal sine, before the band's PEDAL_LEVEL. Measured, not chosen by ear:
 * at 0.12 the pedal was 91-96% of the score's energy in every band
 * (tools/audio-meter), which is #663's fault in a new layer, and through the
 * speaker profile it came back as a comb of harmonics above 260 Hz — inside
 * the register §10 keeps music out of. Here it is felt on a system that
 * reaches 31 Hz and nearly nothing on one that does not. It went up as the
 * ceiling over it came down (#2229), so the pedal itself has not moved.
 */
const PEDAL_GAIN = 0.032;

export interface ScorePartial {
  /** Milliseconds from the start of the phrase. Always on the grid. */
  atMs: number;
  durationMs: number;
  hz: number;
  /** Peak linear gain of this partial, before its layer and the ceiling. */
  gain: number;
  /** The band (0-3) whose opening makes this partial audible. */
  layer: number;
}

/**
 * Compose one phrase, every layer of it.
 *
 * Seeded apart from the menu's phrases, so the water is not the port with
 * more notes in it.
 */
export function scorePhrase(index: number): ScorePartial[] {
  const random = lcg(index * 6007 + 92821);
  const steps = Math.floor(PHRASE_MS / GRID_MS);
  const top = SCORE_PARTIALS_HZ.length - 1;
  const partials: ScorePartial[] = [];

  // Where each sonority begins. Not a quarter of the phrase to the step: a change
  // every twelve seconds for the length of a match is a clock.
  const begins = Array.from({ length: SONORITIES_A_PHRASE + 1 }, (_, i) => {
    const inner = i > 0 && i < SONORITIES_A_PHRASE;
    const stray = inner ? Math.round((random() * 2 - 1) * STRAY_STEPS) : 0;
    return (i * steps) / SONORITIES_A_PHRASE + stray;
  });

  // The step each layer last spoke on, and what it said, as a place in the set.
  const spokeAt = new Array<number>(SCORE_LAYERS).fill(-HOLE_STEPS);
  const said = new Array<number>(SCORE_LAYERS).fill(-1);

  for (let step = 0, part = 0; step < steps; step++) {
    if (step >= begins[part + 1]!) part++;
    const sonority = SCORE_SONORITIES[sonorityAt(index * SONORITIES_A_PHRASE + part)]!;
    const left = begins[part + 1]! - step;
    const resting = left <= REST_STEPS;
    for (let layer = 0; layer < SCORE_LAYERS; layer++) {
      const shape = LAYER_SHAPE[layer]!;
      // Three draws on every step and layer, whether or not it speaks, so one
      // layer's density can be retuned without reshuffling the others' notes.
      const drawn = random() < shape.chance;
      const pick = random();
      const again = random();
      // The floor of the piece opens every sonority and leaves no hole in one.
      const owed = layer === 0 && (step === begins[part] || step - spokeAt[layer]! >= HOLE_STEPS);
      if ((!drawn && !owed) || resting) continue;
      const within = sonority.filter((place) => place < shape.reach);
      let place = Math.floor(pick * within.length);
      // The note it has just had gets one more draw, and stands if that agrees.
      // Never the same note twice would be two notes in strict turn, and a turn is
      // a tune.
      if (within[place] === said[layer]) place = Math.floor(again * within.length);
      said[layer] = within[place]!;
      spokeAt[layer] = step;
      const hz = SCORE_PARTIALS_HZ[within[place]!]!;
      const height = (hz - SCORE_PARTIALS_HZ[0]) / (SCORE_PARTIALS_HZ[top] - SCORE_PARTIALS_HZ[0]);
      partials.push({
        atMs: step * GRID_MS,
        durationMs: Math.min(
          shape.minMs + Math.floor(random() * shape.spanMs),
          left * GRID_MS + OVERHANG_MS
        ),
        hz,
        // The menu's tilt: the top of the set quieter, because the ear favours it.
        gain: 0.05 - 0.025 * height,
        layer,
      });
    }
  }

  return partials;
}

/** What the score should be doing, given what the server says the fleet is. */
export interface ScoreMix {
  /** Gain of each layer, linear. A closed layer is 0. */
  layers: number[];
  /** Gain of the pedal, linear, before PEDAL_GAIN. */
  pedal: number;
  /** §4's band, 0-3, or -1 under Silent Running. */
  band: number;
}

/**
 * The whole of §10's input rule, as one pure function — the same two facts
 * `selfMixFor` reads, so the bed and the score can never disagree about which
 * band the fleet is in.
 */
export function scoreMixFor(fleetSig: number, silentRunning: boolean): ScoreMix {
  if (silentRunning) {
    return { layers: new Array<number>(SCORE_LAYERS).fill(0), pedal: PEDAL_LEVEL[0], band: -1 };
  }
  const band = SELF_BANDS.indexOf(bandFor(fleetSig));
  const level = LAYER_LEVEL[band]!;
  return {
    layers: Array.from({ length: SCORE_LAYERS }, (_, layer) => (layer <= band ? level : 0)),
    pedal: PEDAL_LEVEL[band]!,
    band,
  };
}

/** How often the scheduler checks, as the menu bed's does, and for its reason. */
const QUEUE_TICK_MS = 2_000;

/**
 * The score, as nodes.
 *
 * Built at the unlock gesture with every gain at zero and nothing started.
 * `update` starts it on the first own-force frame and aims the gains from then
 * on; phrases are queued from the score's own timer, never from the Echo tick.
 */
export class Score {
  private readonly context: AudioContext;
  private readonly out: GainNode;
  private readonly pedal: Layer;
  private readonly pedals: OscillatorNode[] = [];
  private readonly layers: Layer[] = [];
  /** What sounds the partials, and holds the ones still sounding. */
  private readonly glass: Glass;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextPhrase = 0;
  private nextPhraseAt = 0;
  private band: number | null = null;
  /** The gain each layer was last aimed at, so a ramp knows if it is a rise. */
  private readonly aimed = new Array<number>(SCORE_LAYERS).fill(0);
  private aimedPedal = 0;
  private stopped = false;

  constructor(context: AudioContext, destination: AudioNode) {
    this.context = context;
    this.glass = new Glass(context);

    this.out = context.createGain();
    this.out.gain.value = SCORE_CEILING;
    this.out.connect(destination);

    // The air register shares one highpass, as the menu's does: belt and braces
    // against an envelope clicking energy down into the contact band.
    const floor = context.createBiquadFilter();
    floor.type = 'highpass';
    floor.frequency.value = MUSIC_BAND.airMinHz;
    floor.connect(this.out);
    for (let layer = 0; layer < SCORE_LAYERS; layer++) {
      this.layers.push(new Layer(context, floor));
    }

    // Straight to the output: the highpass above would remove it entirely.
    this.pedal = new Layer(context, this.out);
    for (const hz of SCORE_PEDAL_HZ) {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = hz;
      const gain = context.createGain();
      gain.gain.value = PEDAL_GAIN;
      osc.connect(gain).connect(this.pedal.level);
      this.pedals.push(osc);
    }
  }

  /** §4's band the score is playing, -1 running silent, null before it began. */
  get playingBand(): number | null {
    return this.band;
  }

  /** Oscillators queued and not yet ended — the harness's "is it composing". */
  get scheduledPartials(): number {
    return this.glass.size;
  }

  /** Aim the score at `mix`. Writes parameters only; the first call also starts it. */
  update(mix: ScoreMix, now: number): void {
    if (this.stopped) return;
    const wasSilent = this.band !== null && this.band < 0;
    if (this.band === null) this.begin(now);
    this.band = mix.band;
    const silent = mix.band < 0;
    // Going silent re-aims even an unchanged target: a layer already falling to
    // 0 from a higher band is on the fall's constant, and §10 closes every layer
    // on the world bus's crossfade. Leaving silence does not, or a layer still
    // closing would be put back on the slow fall.
    const entering = silent && !wasSilent;
    for (let layer = 0; layer < SCORE_LAYERS; layer++) {
      const target = mix.layers[layer] ?? 0;
      this.aim(this.layers[layer]!, target, this.aimed[layer]!, silent, entering, now);
      this.aimed[layer] = target;
    }
    this.aim(this.pedal, mix.pedal, this.aimedPedal, silent, entering, now);
    this.aimedPedal = mix.pedal;
  }

  /**
   * Write a ramp only when the target moved, or when the fleet goes silent (see
   * `update`). The frame arrives at 5 Hz whether or not the band changed, and
   * re-aiming an unchanged target restarts its ramp from wherever it has got
   * to — on the fall's constant, since an equal target is not a rise — so a
   * swell meant to arrive in a second took three.
   * Direction is read against the last target, not the parameter's value,
   * which is wherever the previous ramp has got to and says nothing about it.
   */
  private aim(
    layer: Layer,
    target: number,
    last: number,
    silent: boolean,
    entering: boolean,
    now: number
  ): void {
    if (target === last && !entering) return;
    layer.aim(target, now, silent ? SILENT_S : target > last ? RISE_S : FALL_S);
  }

  private begin(now: number): void {
    for (const osc of this.pedals) osc.start(now);
    this.nextPhraseAt = now;
    // The first phrase is queued from the timer, not here: `update` runs on the
    // Echo tick, and a phrase is a few dozen nodes.
    this.timer = setInterval(() => this.pump(), QUEUE_TICK_MS);
    // Node's runner would otherwise wait on it; a browser timer has no unref.
    (this.timer as unknown as { unref?: () => void }).unref?.();
    setTimeout(() => this.pump(), 0);
  }

  /**
   * Queue every phrase whose start is inside the look-ahead window. The timer's
   * own call, and the audio meter's, whose render is over before a timer fires.
   */
  pump(): void {
    if (this.stopped || this.band === null) return;
    const now = this.context.currentTime;
    const { starts, nextAt } = duePhrases(this.nextPhraseAt, now);
    for (const at of starts) this.schedule(scorePhrase(this.nextPhrase++), at);
    this.nextPhraseAt = nextAt;
    try {
      this.glass.pump(now, now + QUEUE_AHEAD_S);
    } catch {
      // The context closed under us mid-schedule. Nothing to recover.
    }
  }

  private schedule(partials: ScorePartial[], phraseAt: number): void {
    for (const partial of partials) {
      this.glass.play(this.layers[partial.layer]!.level, {
        hz: partial.hz,
        peak: partial.gain,
        at: phraseAt + partial.atMs / 1000,
        seconds: partial.durationMs / 1000,
      });
    }
  }

  /**
   * Close every layer and the pedal, and go on composing underneath.
   *
   * For when there is no fleet left to follow: a result, or a lost signal
   * (docs/audio-direction.md §3, "A picture that stops"). The next frame aims
   * them all again, so a reconnection finds the piece where it would have been.
   */
  windDown(now: number, rampS: number): void {
    if (this.stopped || this.band === null) return;
    for (const layer of this.layers) layer.aim(0, now, rampS);
    this.aimed.fill(0);
    this.pedal.aim(0, now, rampS);
    this.aimedPedal = 0;
  }

  /** End everything. The engine closes the context straight after, so no fade. */
  stop(now: number): void {
    if (this.stopped) return;
    this.stopped = true;
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    try {
      if (this.band !== null) for (const osc of this.pedals) osc.stop(now);
    } catch {
      // A context already closing refuses these.
    }
    this.glass.stop(now);
  }
}
