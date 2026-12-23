/**
 * What a continuous sound costs while nobody can hear it — nothing.
 *
 * docs/audio-direction.md §12 budgets the main thread, and the audio thread has
 * a budget too: it is whatever the picture leaves of the machine. A browser renders
 * everything that is connected, at full price, whether or not its gain is zero,
 * and this directory is mostly beds that are built once, held for the match and
 * silent for nearly all of it: residue nobody has found, five waters out of the
 * six, a crystal field that is on another map. Written the plain way they cost
 * three times what everything audible did (#2229).
 *
 * Two things keep that from being so. A layer is connected only while it has a
 * level (`Layer`), and a parameter something is always moving is read once a
 * block and not once a sample (`perBlock`).
 */

const SILENCE = new WeakMap<AudioContext, AudioBuffer>();

/**
 * Call `then` once the *audio* clock reaches `at`.
 *
 * Not a timer. A hidden tab stops the audio clock and not the timers (§12), so
 * a timer set for the end of a fade goes off with the fade still to come, and
 * whatever it cuts is cut in the middle.
 */
export function atAudioTime(context: AudioContext, at: number, then: () => void): void {
  let silence = SILENCE.get(context);
  if (silence === undefined) {
    silence = context.createBuffer(1, 1, context.sampleRate);
    SILENCE.set(context, silence);
  }
  const bell = context.createBufferSource();
  bell.buffer = silence;
  bell.connect(context.destination);
  bell.addEventListener('ended', () => {
    bell.disconnect();
    then();
  });
  bell.start(at);
}

/** Time constants a fade is given before it counts as finished: 78 dB down. */
const GONE = 9;

/** One continuous sound's level, and whether it is being rendered at all. */
export class Layer {
  /** Feed the layer into this. */
  readonly level: GainNode;
  private aimed = 0;
  /** The time constant it was last aimed on. */
  private tau = 0;
  private connected = false;
  /** Which fade is the latest, so an earlier one's end cannot cut a later one short. */
  private fades = 0;

  constructor(
    private readonly context: AudioContext,
    private readonly destination: AudioNode
  ) {
    this.level = context.createGain();
    this.level.gain.value = 0;
  }

  /** Whether the layer is in the mix at all, sounding or still fading. */
  get rendered(): boolean {
    return this.connected;
  }

  /** Take the layer to `gain`, on a time constant of `tau` seconds. */
  aim(gain: number, now: number, tau: number): void {
    // Gone, or on its way there and asked to go no faster: the end of the fade it
    // is on is already on the clock.
    if (gain === 0 && this.aimed === 0 && (!this.connected || tau >= this.tau)) return;
    this.aimed = gain;
    this.tau = tau;
    if (!this.connected) {
      this.level.connect(this.destination);
      this.connected = true;
    }
    this.level.gain.setTargetAtTime(gain, now, tau);
    const fade = ++this.fades;
    if (gain > 0) return;
    atAudioTime(this.context, now + tau * GONE, () => {
      if (fade !== this.fades) return;
      this.level.disconnect();
      this.connected = false;
    });
  }
}

/**
 * Have a parameter read once a render quantum, which is 2.7 ms.
 *
 * A filter, a panner and an oscillator each work themselves out afresh for
 * every value they are handed, and one that is always being moved is handed
 * forty-eight thousand a second. Nothing this is used on moves fast enough for
 * the steps to be heard. Where a browser has no such setting this does nothing.
 */
export function perBlock(param: AudioParam): AudioParam {
  param.automationRate = 'k-rate';
  return param;
}
