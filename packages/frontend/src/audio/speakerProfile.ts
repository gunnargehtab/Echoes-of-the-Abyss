/**
 * The speaker profile — docs/audio-direction.md §11 (#663).
 *
 * §11 has listed this among the accessibility requirements since the document
 * was written and it has never existed: "a compressed, small-speaker mix that
 * preserves the 40-160 Hz contact band by adding harmonics rather than relying
 * on fundamentals no laptop can reproduce."
 *
 * Every report of this mix being physically uncomfortable has come from a
 * phone, and the measurement (tools/audio-meter) says why. The reported
 * picture measures -21.9 LUFS integrated — four decibels *under* §12's target,
 * so it is not too loud by any meter — and **78% of its energy sits below
 * 200 Hz**. A phone speaker is very inefficient in that band and distorts when
 * driven there, so level arriving below 200 Hz comes back as harshness instead
 * of as sound. That is a mix a meter calls correct and a listener calls
 * painful, and both are right.
 *
 * It is nobody's layer. §4's plant bed, §3's pressure-thump and §8's four
 * drive signatures all live between 40 and 200 Hz because that is what a
 * submarine sounds like. The band is the sound design, so the answer cannot be
 * to move the sound design — it is to deliver it differently on a device that
 * cannot play that band, which is exactly what §11 asked for.
 *
 * ## How it works
 *
 * Two paths in parallel, summed.
 *
 * ```text
 *          ┌─► high-pass 210 ─► high shelf 600 ────────────────────────┐
 *   input ─┤                                                           ├─► out
 *          └─► low-pass 200 ─► shaper ─► high-pass 320 ─► lift ────────┘
 * ```
 *
 * The **direct path** does not carry the low band at all. That is the whole
 * design and the first draft of this file got it wrong: it used a -10 dB
 * shelf, on the reasoning that a cut was heavy-handed, and the result was that
 * both paths carried the band — the reconstruction *and* the fundamentals it
 * was reconstructing, ten decibels down. Ten decibels down is not gone, and a
 * sustained tone is the most noticeable thing in any mix, so the hum this file
 * exists to remove survived its own fix. The player reported it in the same
 * word they had used before, which is what a partial fix sounds like.
 *
 * Replacement, then, not attenuation: below 210 Hz the direct path is filtered
 * away and the harmonic path is what the band becomes. This is the topology
 * every small-speaker bass processor uses, and the reason it is a *profile*
 * with a switch is exactly so it can be this aggressive — a player on speakers
 * that reach the bottom octave turns it off and loses nothing.
 *
 * The **harmonic path** is the half §11 actually specifies. It isolates the
 * information band, generates its harmonic series with a static non-linearity,
 * and keeps only what lands above 320 Hz — where a small speaker is efficient.
 * The fundamental is never sent; the ear puts it back. This is the same
 * missing-fundamental reconstruction that lets a telephone carry a 100 Hz
 * voice through a channel that starts at 300 Hz, and it is why a contact at
 * 55 Hz stays a contact at 55 Hz rather than becoming a contact at 330.
 *
 * ## Why the compression is a curve and not a compressor
 *
 * §11 asks for a *compressed* mix, and the obvious tool is the one engine.ts
 * already refused for the output ceiling: Chromium's `DynamicsCompressorNode`
 * applies an internal makeup gain of 3-7 dB depending on threshold, which
 * silently moves the integrated level §12 pins and does it by an amount no
 * other engine need match. That argument has not changed.
 *
 * So the dynamic range comes down by the same means the ceiling holds: a
 * static soft knee, lower than the ceiling's, that leaves quiet material
 * untouched and progressively narrows the top of the range. It is arithmetic
 * rather than a behaviour, so it renders identically everywhere, adds no
 * latency and has nothing to pump. What it is not is a real compressor — it
 * has no time constants, so it cannot make a quiet passage louder, only stop a
 * loud one running away. That is the trade, stated rather than hidden.
 */

import { Layer } from './layer.ts';
import { BUTTERWORTH_DB } from './noise.ts';

/**
 * The profile's fixed numbers. TUNABLE — §11 specifies the *behaviour* and the
 * band to preserve, and pins none of these.
 */
export const SPEAKER_PROFILE = {
  /**
   * Where the direct path stops carrying the mix, Hz.
   *
   * Above the whole of the contact band §11 names (40-160) on purpose: this is
   * what stops that band reaching the driver as excursion, and the harmonic
   * path below is what carries it instead. 12 dB per octave, so a 44 Hz plant
   * tone arrives about 26 dB down rather than the 10 dB a shelf left it at —
   * the difference between a hum that is quieter and a hum that is gone.
   */
  CUT_HZ: 210,

  /**
   * How many biquads each crossover filter is built from.
   *
   * Two, so each side is 24 dB per octave rather than 12. A single biquad was
   * not enough and the measurement said so plainly: with one pole-pair a side,
   * the share of the mix between 60 and 200 Hz barely moved when the direct
   * path went from a -10 dB shelf to a full cut, because both filters were
   * still leaking most of an octave either side of their corner. A crossover
   * that gentle does not replace a band, it smears it — and the smear is
   * exactly the sustained low-mid energy a phone speaker turns into a hum.
   */
  POLES: 2,

  /** The band the harmonic path reads, Hz. Everything the mix hides below. */
  READ_HZ: 200,

  /**
   * Where the generated harmonics are allowed to start, Hz.
   *
   * Above the driver's own knee, and high enough that the fundamental itself
   * and the shaper's DC offset are both gone. A 44 Hz plant tone arrives as
   * its 6th harmonic and up, spaced 44 Hz apart, which the ear resolves as a
   * 44 Hz residue pitch — the plant keeps its pitch without being sent it.
   */
  HARMONIC_HZ: 320,

  /**
   * How hard the shaper is driven, and how much of its output is even.
   *
   * Even harmonics (2nd, 4th) read as weight and odd ones (3rd, 5th) as edge,
   * and a series with both is what the ear reconstructs a fundamental from —
   * either alone is a thinner cue.
   *
   * The drive is where §11's "compressed" is actually paid, and it is the
   * number this file is tuned on — against §4's scale rather than against a
   * single reading. A `tanh` saturates, so the harder it is driven the less
   * its output depends on its input. Too little and the profile *expands* the
   * scale, because quiet material generates almost no harmonic and the
   * harmonic path is now the only thing carrying the low band; too much and it
   * flattens it. §4's climb from SIG 10 to SIG 80 spans 14.3 dB unprofiled,
   * measured on the bed alone (tools/audio-meter `bed:` and `bed-profile:`):
   *
   * | drive | §4's span, profiled | left between 60 and 200 Hz |
   * | --- | --- | --- |
   * | 8 | 18.0 dB — expanded | 8% |
   * | 12 | 14.6 dB — unchanged | 6% |
   * | 20 | 9.8 dB — compressed by a third | 4% |
   * | 30 | 6.4 dB — half the scale gone | 4% |
   *
   * 20 was the setting, chosen on that table, and it was the hum #663 was
   * reported on a third time. A `tanh` driven that hard is a clipper: it turns
   * the 44 Hz plant tone into a dense comb of harmonics 44 Hz apart, piled up
   * between 300 and 450 Hz, which is exactly where a phone speaker is most
   * efficient. Rendered with the bed alone at SIG 18 (tools/audio-meter's
   * production classes), 78% of the profiled energy above 200 Hz sat on that
   * comb against 13% unprofiled, and the harmonic path supplied 18 dB of the
   * bed's whole level. The table measured the scale and the band split, and
   * neither of those is what a sustained tone *sounds* like.
   *
   * 4 is the setting, and it was chosen by ear rather than by table: of five
   * loudness-matched renders played on the reporting phone, it is the one the
   * player said sounds right. A gentle drive keeps the generator near linear,
   * so the series falls away quickly instead of running up the band — the
   * bed's weight moves down to 200-320 Hz and the comb's share above 200 Hz
   * drops to two-thirds. It widens §4's climb a little rather than flattening
   * it (17.1 dB from SIG 10 to SIG 80, against 14.3 unprofiled and 9.8 at 20),
   * which is the recoverable direction, and with LIFT carrying the level a
   * gentle drive no longer manufactures, SIG 10 stays at -47.8 LUFS — above
   * the -51.5 that ruled out a gentle drive the first time.
   *
   * **Written here as 8, and it is the same sound** (#2229). A shaper reads its
   * curve over an input of ±1, the curves here cover ±RANGE, and nothing scaled
   * one to the other, so every drive in the paragraphs above rendered at twice
   * its figure and the knee below at half of its own. The pre-gain is there now
   * and the figures are the ones that were heard: 8 is what the player chose.
   */
  DRIVE: 8,
  EVEN: 0.45,

  /**
   * How much of the harmonic path is mixed back in, linear.
   *
   * Well above unity, and it has to be once DRIVE is gentle: a near-linear
   * generator makes a small series, and at the 0.55 this used to be the bed
   * went nearly silent on a phone. LIFT is what sets the bed against the
   * contacts, because the bed is almost all harmonic path and a contact is not.
   * Of the lifts measured (0.55, 1.5, 3, 6) with the reported scene held at
   * TRIM's level, 6 keeps that balance closest to the unprofiled mix: the bed
   * at SIG 18 sits 12.0 dB under the seven-contact scene, against 9.5 dB
   * unprofiled and 6.8 dB at the old drive — which was the hum pushed *up*
   * towards the contacts, not only moved in frequency.
   */
  LIFT: 6,

  /**
   * The static knee the profile compresses against, linear.
   *
   * Below the ceiling's 0.6 (engine.ts CEILING.KNEE), so the profile narrows
   * the range before the ceiling has anything to catch. Asymptotic to the same
   * -1 dBTP, so the profile can never be the reason the output clips.
   */
  KNEE: 0.175,
  PEAK: 0.4455,

  /**
   * Output trim, linear. Applied after the knee, so the knee still has
   * something to work on.
   *
   * The harmonic path *adds* energy, and a profile that made the mix louder
   * would answer #663 with the fault it was reported for. Untrimmed, the
   * profile reads about a decibel *hotter* than the mix it replaces, because a
   * K-weighted meter finally counts energy that had been sitting in a band it
   * discounts.
   *
   * Set so the reported scene lands at -28.6 LUFS, which is not arithmetic:
   * it is the level the player who filed #663 called fine. They then said the
   * hum was still there, so this round changes the spectrum and holds the
   * level exactly where it was — one variable at a time, because a report of
   * "better" that could be either change is a report that settles nothing.
   *
   * Re-derived when DRIVE went to 4 and LIFT to 6, at the same -28.6: a lift
   * that large would otherwise put the scene 6.6 dB hotter, and the level is
   * still not the variable being changed.
   *
   * Erring quiet remains the recoverable direction. Too soft has a master
   * volume and §11's +12 dB contact boost; too loud has this issue filed three
   * times.
   */
  TRIM: 0.2,

  /**
   * A high shelf on the direct path, Hz and dB: where the score lives (§10,
   * above 800 Hz), given back the level TRIM takes from it (#1603).
   *
   * TRIM was set on a scene whose energy is 78% below 200 Hz, and that energy
   * reaches the output through LIFT's +15.6 dB before TRIM's -26.1. Material
   * above the cut takes TRIM with nothing in front of it, so the profile took
   * the score at full plant 19.4 dB down where it took the SIG 80 scene 9.1 dB
   * — 28 dB under that scene rather than the 17.5 it sits unprofiled, which on
   * a phone is §10's swell gone. A small speaker plays this band well; nothing
   * about it needed taking down further than the rest of the mix.
   *
   * On the direct path only, so the harmonic path's comb — the hum #663 was
   * reported on three times, piled between 300 and 450 Hz — is not lifted
   * with it. The gain is solved, not heard: with the corner at 600 Hz, 12 dB
   * puts the profiled score 17.3 dB under the profiled SIG 80 scene, moves the
   * profiled Sorrowgate scenes 0.2 dB or less and the bed-only cases within the
   * meter's half-decibel run-to-run spread, so TRIM's level still stands (tools/audio-meter `score-out-profile:` and `profile:`). The
   * corner sits low enough that the score's lowest partial (1,046.5 Hz) gets
   * 10.6 of the 12, and high enough that 450 Hz gets 3.2 and 320 Hz 1.1.
   *
   * Before the knee rather than beside TRIM, and that was measured both ways.
   * After the knee it lifts the harmonic path's series above 600 Hz as well:
   * the profiled scenes came up 2-3 dB, their peaks from -27.1 to -12.6 dBTP.
   * Before it, the full tuned bed is the one layer it takes into the knee —
   * peak on the knee's ceiling, a loss of 11 dB like the scenes' — with under
   * 1% of the bed below 800 Hz, so no difference tones land where the hum was
   * (`tuned-out-profile:full`).
   */
  SHELF_HZ: 600,
  SHELF_DB: 9,

  /** Samples in each curve. Odd, so the midpoint is exactly zero. */
  POINTS: 4097,

  /** Input range the curves cover, as a multiple of full scale. */
  RANGE: 2,
} as const;

/**
 * The harmonic generator, as a pure function of level.
 *
 * **Asymmetric on purpose, and it has to be.** An odd transfer function —
 * `tanh` on its own — produces only odd harmonics, so a shaper kept symmetric
 * for tidiness would emit the 3rd and 5th and no 2nd at all. Even harmonics
 * require asymmetry; there is no third option. Squaring the driven signal
 * supplies them, at the cost of a DC term, and `HARMONIC_HZ`'s high-pass
 * downstream is what removes that term. That filter is therefore not a
 * refinement of this design but a load-bearing part of it: without it the
 * offset would push a rail into everything after it and spend the driver's
 * excursion on a constant.
 *
 * Exported so the series can be asserted arithmetically rather than inferred
 * from a node's settings — the whole claim of this file is about which
 * harmonics exist, and that is a property of this function.
 */
export function harmonicShape(level: number): number {
  const driven = Math.tanh(SPEAKER_PROFILE.DRIVE * level);
  return (1 - SPEAKER_PROFILE.EVEN) * driven + SPEAKER_PROFILE.EVEN * driven * driven;
}

/**
 * The profile's soft knee — identity below KNEE, asymptotic to PEAK above it.
 *
 * Same shape as the output ceiling's and deliberately so: one idea, at two
 * thresholds, doing dynamic-range reduction at the first and hearing safety at
 * the second.
 */
export function compressShape(level: number): number {
  const sign = level < 0 ? -1 : 1;
  const magnitude = Math.abs(level);
  if (magnitude <= SPEAKER_PROFILE.KNEE) return level;
  const span = SPEAKER_PROFILE.PEAK - SPEAKER_PROFILE.KNEE;
  return (
    sign * (SPEAKER_PROFILE.KNEE + span * Math.tanh((magnitude - SPEAKER_PROFILE.KNEE) / span))
  );
}

/** A curve sampled over [-RANGE, RANGE], as a WaveShaperNode wants it. */
function curveOf(shape: (level: number) => number): Float32Array<ArrayBuffer> {
  // Allocated over an explicit ArrayBuffer for the reason the ceiling's is:
  // the default Float32Array type admits a SharedArrayBuffer and
  // `WaveShaperNode.curve` does not.
  const curve = new Float32Array(new ArrayBuffer(SPEAKER_PROFILE.POINTS * 4));
  const last = SPEAKER_PROFILE.POINTS - 1;
  for (let i = 0; i <= last; i++) {
    curve[i] = shape(((i / last) * 2 - 1) * SPEAKER_PROFILE.RANGE);
  }
  return curve;
}

export function harmonicCurve(): Float32Array<ArrayBuffer> {
  return curveOf(harmonicShape);
}

export function compressCurve(): Float32Array<ArrayBuffer> {
  return curveOf(compressShape);
}

/**
 * `POLES` biquads of one type in series, at one corner.
 *
 * Butterworth Q on each section, which is not the textbook alignment for a
 * cascade — two 0.707 sections give -6 dB at the corner rather than -3 — and
 * is the right trade here: the corner is a crossover between two paths that
 * are summed, so a little dip where they meet costs less than the resonant
 * peak a higher Q would put in the band this whole file is trying to empty.
 */
function cascade(
  context: AudioContext,
  type: 'highpass' | 'lowpass',
  hz: number
): { input: BiquadFilterNode; output: BiquadFilterNode } {
  let first: BiquadFilterNode | null = null;
  let last: BiquadFilterNode | null = null;
  for (let i = 0; i < SPEAKER_PROFILE.POLES; i++) {
    const section = context.createBiquadFilter();
    section.type = type;
    section.frequency.value = hz;
    section.Q.value = BUTTERWORTH_DB;
    if (first === null) first = section;
    else last!.connect(section);
    last = section;
  }
  return { input: first!, output: last! };
}

/** What `createSpeakerProfile` hands back: where to feed it, and its switch. */
export interface SpeakerProfile {
  /** Connect the mix to this. */
  input: GainNode;
  /**
   * Turn the profile on or off, ramped.
   *
   * A cross-fade between two paths rather than a switch, because a player may
   * flip this mid-match and a graph edge added or removed under a running mix is
   * a click at best. So each path is in the graph only while it can be heard,
   * and it is joined and parted while its own level is nothing.
   */
  set(on: boolean, now: number): void;
}

/** Seconds to cross-fade between the profile and the plain mix. */
const SWITCH_S = 0.12;

/**
 * Build the profile between `destination` and whatever feeds the returned
 * input.
 *
 * Both the profile chain and a plain bypass are built, and `set` moves the
 * level between them. The profile is two shapers at four times the rate and
 * nine filters, and wired up regardless it was 44% of what a quiet mix asked of
 * the audio thread, on every machine that will never turn it on (#2229).
 */
export function createSpeakerProfile(
  context: AudioContext,
  destination: AudioNode
): SpeakerProfile {
  const input = context.createGain();

  // --- the plain mix, for when the profile is off ---------------------------
  const bypass = new Layer(context, destination);
  input.connect(bypass.level);
  bypass.aim(1, context.currentTime, 0);

  // --- the profile ----------------------------------------------------------
  const profile = new Layer(context, destination);

  const summed = context.createGain();
  summed.gain.value = 1;

  // Direct: the mix, without the band the driver cannot play.
  const cut = cascade(context, 'highpass', SPEAKER_PROFILE.CUT_HZ);
  input.connect(cut.input);
  // And the band above it given back what TRIM takes. Here, ahead of the sum
  // and so of the knee: after the knee it would lift the harmonic path's
  // series too (SHELF_HZ has the readings).
  const shelf = context.createBiquadFilter();
  shelf.type = 'highshelf';
  shelf.frequency.value = SPEAKER_PROFILE.SHELF_HZ;
  shelf.gain.value = SPEAKER_PROFILE.SHELF_DB;
  cut.output.connect(shelf).connect(summed);

  // Harmonic: read the low band, generate its series, keep what a small
  // speaker can actually radiate.
  const read = cascade(context, 'lowpass', SPEAKER_PROFILE.READ_HZ);

  // Both curves cover ±RANGE and a shaper reads its curve over ±1, so each is
  // fed through 1/RANGE, exactly as the output ceiling is (engine.ts).
  const intoCurve = (): GainNode => {
    const scale = context.createGain();
    scale.gain.value = 1 / SPEAKER_PROFILE.RANGE;
    return scale;
  };

  const generator = context.createWaveShaper();
  generator.curve = harmonicCurve();
  generator.oversample = '4x';

  const keep = cascade(context, 'highpass', SPEAKER_PROFILE.HARMONIC_HZ);

  const lift = context.createGain();
  lift.gain.value = SPEAKER_PROFILE.LIFT;

  input.connect(read.input);
  read.output.connect(intoCurve()).connect(generator).connect(keep.input);
  keep.output.connect(lift).connect(summed);

  // The static knee, then the trim — in that order, because a trim ahead of
  // the knee would move the whole profile below it and leave the compression
  // doing nothing at all. The knee works at the profile's natural level and
  // the trim decides what leaves.
  const compress = context.createWaveShaper();
  compress.curve = compressCurve();
  compress.oversample = '4x';

  const trim = context.createGain();
  trim.gain.value = SPEAKER_PROFILE.TRIM;

  summed.connect(intoCurve()).connect(compress).connect(trim).connect(profile.level);

  let chosen = false;
  return {
    input,
    set(on: boolean, now: number): void {
      // The first word is what the device already is, not a change to it, and a
      // cross-fade there played a phone the opening of its match unprofiled.
      const tau = chosen ? SWITCH_S / 3 : 0;
      chosen = true;
      profile.aim(on ? 1 : 0, now, tau);
      bypass.aim(on ? 0 : 1, now, tau);
    },
  };
}

/**
 * Whether this device should start with the profile on.
 *
 * There is no Web API that says how big a speaker is, so this is a proxy and
 * says so: a coarse pointer on a small screen is a phone, and a phone is the
 * device every report of #663 has come from. It is the same shape as
 * `reducedMotion` reading `prefers-reduced-motion` — a default taken from what
 * the environment already says, honoured only until the player touches the
 * control.
 *
 * Guarded twice over, like that one: `matchMedia` does not exist under the
 * test runner, and some privacy modes throw on it rather than answering.
 */
export function prefersSpeakerProfile(): boolean {
  try {
    return globalThis.matchMedia?.('(pointer: coarse) and (max-width: 900px)').matches === true;
  } catch {
    return false;
  }
}
