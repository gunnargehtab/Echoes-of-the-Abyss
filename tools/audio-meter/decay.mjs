/**
 * How long a sound takes to die away — the seconds to fall 60 dB, in Node.
 *
 * docs/audio-direction.md §9 gives each water a length, and a length is not a loudness:
 * two tails can read alike on the meter beside this and one of them be over in a third of
 * the time. Until #2239 all six waters were the same one, and nothing here could say so.
 *
 * Read as room acoustics reads it (ISO 3382): in the octave round 500 Hz, from what is
 * still to come of the sound at each moment rather than from the sound itself, which for
 * noise is too ragged to lay a line on. The line is laid from 5 dB down to 25 and carried
 * on to 60, because the last of it is under everything else in any mix.
 */

/** One second-order bandpass over a channel, `hz` in the middle of an octave. */
function octave(samples, hz, rate) {
  const w = (2 * Math.PI * hz) / rate;
  const alpha = Math.sin(w) / (2 * Math.SQRT2);
  const [a0, a1, a2] = [1 + alpha, -2 * Math.cos(w), 1 - alpha];
  const out = new Float64Array(samples.length);
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  for (let i = 0; i < samples.length; i++) {
    const y = (alpha * (samples[i] - x2) - a1 * y1 - a2 * y2) / a0;
    [x2, x1, y2, y1] = [x1, samples[i], y1, y];
    out[i] = y;
  }
  return out;
}

/**
 * Seconds for what is in `channels` to fall 60 dB, or NaN for a sound that does not:
 * silence, or one still going when the render ends.
 */
export function fallS(channels, rate, hz = 500) {
  // Twice through: one section's skirts let the thump under it in.
  const heard = channels.map((channel) => octave(octave(channel, hz, rate), hz, rate));
  const left = new Float64Array(heard[0]?.length ?? 0);
  let sum = 0;
  for (let i = left.length - 1; i >= 0; i--) {
    for (const channel of heard) sum += channel[i] * channel[i];
    left[i] = sum;
  }
  if (sum <= 0) return NaN;
  const down = (db) => left.findIndex((energy) => energy < sum * 10 ** (-db / 10));
  const [from, to] = [down(5), down(25)];
  if (from < 0 || to < 0 || to > 0.9 * left.length) return NaN;
  return (3 * (to - from)) / rate;
}
