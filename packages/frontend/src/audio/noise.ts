/**
 * Noise, shared — the raw material of every bed, wash, burst and breath here.
 *
 * One buffer per context, read by many sources. Filling it is the single most
 * expensive thing this directory does, so the cost is paid once, at the unlock
 * gesture, and the readers are free. A WeakMap rather than a module-level
 * singleton: a buffer belongs to the context that made it, and holding one
 * after the context closes would pin a dead device handle for the life of the
 * page. The walks (`createDrift`) have a small one of their own, filled when the first
 * of them is asked for.
 *
 * **Eight seconds, and the length matters** (#2229). It used to be one, on the
 * reasoning that the loop *point* is inaudible under the filters everything
 * applies. The point was; the loop was not. One second for ever is a pattern
 * repeating at 1 Hz, so every layer made of it carried a pulse — on the residue
 * beds each second measured identical to the one before it — and a narrow
 * filter is what turns that into something the ear counts. A steady pulse is a
 * beat, which docs/audio-direction.md §8 reserves to the Consortium.
 *
 * Every reader also starts somewhere of its own in it (`startNoise`), so two
 * layers are two noises rather than one noise played twice.
 *
 * **It is filled louder on a faster device** (#2261), and nothing that reads it makes up
 * for the rate again: see `noiseLift`.
 */

/** TUNABLE — the loop's length, seconds. 1.5 MB at 48 kHz, once per context. */
export const NOISE_S = 8;

/**
 * TUNABLE — how much noise the walks are read from, samples. At the fastest any of them
 * turns, thirteen a second, it is an hour and twenty minutes before one comes round.
 */
const WALK_SAMPLES = 2 ** 16;

const NOISE_BY_CONTEXT = new WeakMap<AudioContext, AudioBuffer>();
const WALK_BY_CONTEXT = new WeakMap<AudioContext, AudioBuffer>();

/**
 * How far to raise noise for it to be as loud as at 48 kHz, where the mix was measured.
 *
 * White noise is spread over everything the device can carry, so at 96 kHz half of it is
 * above hearing, and any band of what is left is 3 dB down. A sound with pitches in it
 * stays where it was, and the two of them part.
 *
 * Not exported: it is in the buffer, and a voice that raised its own noise as well would
 * be 3 dB too loud on the devices this is for and right on the one it was written on.
 */
function noiseLift(context: AudioContext): number {
  return Math.sqrt(context.sampleRate / 48000);
}

/**
 * Noise between -`peak` and `peak`, made on first ask and kept in `kept`, or null where
 * there is no buffer to be had. `Math.random` deliberately: this is presentation, and the
 * simulation's determinism rules stop at the audio boundary (§12).
 */
function filled(
  kept: WeakMap<AudioContext, AudioBuffer>,
  context: AudioContext,
  length: number,
  peak: number
): AudioBuffer | null {
  const cached = kept.get(context);
  if (cached !== undefined) return cached;
  try {
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * peak;
    kept.set(context, buffer);
    return buffer;
  } catch {
    return null;
  }
}

/** The context's noise, as loud on this device as the mix was measured to be. */
export function ensureNoiseBuffer(context: AudioContext): AudioBuffer | null {
  return filled(NOISE_BY_CONTEXT, context, context.sampleRate * NOISE_S, noiseLift(context));
}

/** A looping reader of the noise, not yet started — see `startNoise`. */
export function createNoiseSource(context: AudioContext): AudioBufferSourceNode | null {
  return looping(context, ensureNoiseBuffer(context));
}

function looping(context: AudioContext, buffer: AudioBuffer | null): AudioBufferSourceNode | null {
  if (buffer === null) return null;
  try {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    return source;
  } catch {
    return null;
  }
}

/**
 * Successive shares of a whole, spread as evenly as any count of them can be:
 * the golden ratio's multiples. Where a reader starts in the noise, and which
 * way a voice's own clock is turned (`contactVoice.ts`), both want "different
 * from every other one", and neither wants a dice roll that can come up twice.
 */
const GOLDEN = 0.6180339887498949;
let drawn = 0;
export function nextShare(): number {
  return (drawn++ * GOLDEN) % 1;
}

/** Start a noise reader at `at`, from a place in the buffer no other reader has. */
export function startNoise(source: AudioBufferSourceNode, at = 0): void {
  source.start(at, nextShare() * NOISE_S);
}

/**
 * Noise with width and no direction: two readers of the one buffer, a side each,
 * so the ears are never told the same thing (docs/audio-direction.md §9). Started
 * already; `sources` is what to stop, and `ears` is where each goes in.
 *
 * It is what an ocean is allowed. A pan is a bearing, and §3's Tier-1 voice is
 * known by standing still in the middle of the head, where every bed in the mix
 * used to stand with it (#2229).
 */
export function createWideNoise(context: AudioContext): {
  out: GainNode;
  sources: AudioBufferSourceNode[];
  ears: StereoPannerNode[];
} {
  const out = context.createGain();
  const sources: AudioBufferSourceNode[] = [];
  const ears: StereoPannerNode[] = [];
  for (const side of [-1, 1]) {
    const source = createNoiseSource(context);
    if (source === null) continue;
    const pan = context.createStereoPanner();
    pan.pan.value = side;
    source.connect(pan).connect(out);
    startNoise(source);
    sources.push(source);
    ears.push(pan);
  }
  return { out, sources, ears };
}

/**
 * A slow random walk between -1 and 1, turning about `hz` times a second — the
 * movement in anything here that is meant to be alive. Started already.
 *
 * It is noise played very slowly: the source interpolates between samples, so
 * at a few samples a second what comes out is a smooth wander, and it is over an
 * hour coming round. An oscillator would have been an LFO, and an LFO is a period
 * the ear finds.
 *
 * From a buffer of its own, which no rate raises. All of a walk is far below
 * hearing whatever the device runs at, so there is nothing to make up, and read
 * from the noise it would swing 1.4 times as far at 96 kHz.
 */
export function createDrift(context: AudioContext, hz: number): AudioBufferSourceNode | null {
  const buffer = filled(WALK_BY_CONTEXT, context, WALK_SAMPLES, 1);
  const source = looping(context, buffer);
  if (buffer === null || source === null) return null;
  source.playbackRate.value = hz / context.sampleRate;
  source.start(0, nextShare() * buffer.duration);
  return source;
}

/**
 * Butterworth, as a `BiquadFilterNode` wants to hear it.
 *
 * **A lowpass or a highpass reads `Q` in decibels**; every other type reads it
 * as a ratio (Web Audio, "BiquadFilterNode"). Butterworth is a ratio of 0.707,
 * which is -3 dB here, and writing 0.707 is a different filter: a resonant one,
 * 1.7 dB proud just past its corner. Four corners in the output chain were
 * written that way (#2229), so one name holds the figure now.
 */
export const BUTTERWORTH_DB = 20 * Math.log10(Math.SQRT1_2);
