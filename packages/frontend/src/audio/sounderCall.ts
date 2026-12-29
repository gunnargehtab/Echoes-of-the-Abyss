/**
 * The Sounder's answering call — docs/audio-direction.md §5 (#2231).
 *
 * "The only sound in the game that means *you have made a mistake that is now
 * coming.*" It is built to be useless as intelligence and complete as a warning,
 * and most of what is below is that sentence:
 *
 * - **Nowhere.** It goes to its bus with no panner in the way, and it is the same
 *   sound at the same level every time. One that came louder or duller would be
 *   heard as nearer or further, and the server sent neither.
 * - **No instruction.** §4 has *falls* mean dive and keeps *rises* for the crush
 *   cue, so it sinks and comes back to the note it began on.
 * - **Nobody's.** Two long notes and no beat, since a beat is the Consortium's (§8).
 */

import { BUTTERWORTH_DB, createNoiseSource, noiseLift, startNoise } from './noise.ts';

/** How long it sounds, seconds: two notes, the second the longer. TUNABLE. */
export const SOUNDER_CALL_S = 8;

/** The note it is on, and the one it sinks to and comes back from, Hz. TUNABLE. */
const NOTE = { HZ: 33, SUNK_HZ: 25 } as const;

/**
 * Its partials, index n being harmonic n+1. TUNABLE.
 *
 * Most of it is up the series, for the plant's reason (`selfVoice.ts`,
 * TONE_PARTIALS): nothing a player is likely to own reproduces 33 Hz, and the ear
 * puts back a fundamental it was not sent.
 */
const PARTIALS = [0.3, 0.5, 0.6, 0.55, 0.5, 0.46, 0.42, 0.38, 0.33, 0.27, 0.2, 0.13] as const;

/** When each note swells, when it is at its height, when it has let go, and how loud. TUNABLE. */
const NOTES = [
  { fromS: 0, fullS: 0.9, turnS: 1.9, level: 0.8 },
  { fromS: 3, fullS: 4.4, turnS: 5.6, level: 1 },
] as const;

/** How hard it is sent, so that it stands where §12's table says. TUNABLE. */
const LEVEL = 0.28;

/** Two throats a few cents apart, so a held note is alive and not a test tone. TUNABLE. */
const THROATS = [
  { cents: 0, level: 0.7 },
  { cents: 11, level: 0.4 },
] as const;

function voiceWave(context: AudioContext): PeriodicWave | null {
  try {
    const imag = new Float32Array([0, ...PARTIALS]);
    return context.createPeriodicWave(new Float32Array(imag.length), imag, {
      disableNormalization: true,
    });
  } catch {
    // The oscillators keep their sine: a thinner call, and still a warning.
    return null;
  }
}

export function playSounderCall(context: AudioContext, destination: AudioNode, at: number): void {
  const ends = at + SOUNDER_CALL_S;
  // Everything over this is taken by the water it has come through.
  const water = context.createBiquadFilter();
  water.type = 'lowpass';
  water.frequency.value = 600;
  water.Q.value = BUTTERWORTH_DB;
  water.connect(destination);

  const swell = context.createGain();
  swell.connect(water);
  swell.gain.setValueAtTime(0, at);
  for (const { fromS, fullS, turnS, level } of NOTES) {
    swell.gain.setTargetAtTime(level * LEVEL, at + fromS, (fullS - fromS) / 3);
    swell.gain.setTargetAtTime(0, at + turnS, 0.4);
  }

  const wave = voiceWave(context);
  for (const { cents, level } of THROATS) {
    const throat = context.createOscillator();
    const gain = context.createGain();
    if (wave !== null) throat.setPeriodicWave(wave);
    throat.detune.value = cents;
    gain.gain.value = level;
    throat.frequency.setValueAtTime(NOTE.HZ, at);
    throat.frequency.exponentialRampToValueAtTime(NOTE.SUNK_HZ, at + NOTES[1].fullS);
    throat.frequency.exponentialRampToValueAtTime(NOTE.HZ, ends - 0.8);
    throat.connect(gain).connect(swell);
    throat.start(at);
    throat.stop(ends);
  }

  // The size of it: water moved by the note, under the note and with it.
  const breath = createNoiseSource(context);
  if (breath === null) return;
  const body = context.createBiquadFilter();
  const gain = context.createGain();
  body.type = 'bandpass';
  body.frequency.value = 130;
  body.Q.value = 0.8;
  gain.gain.value = 0.7 * noiseLift(context);
  breath.connect(body).connect(gain).connect(swell);
  startNoise(breath, at);
  breath.stop(ends);
}
