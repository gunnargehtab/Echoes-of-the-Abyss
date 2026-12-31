/**
 * Your own loudness — docs/audio-direction.md §4.
 *
 * "The SIG meter is the readout. The self-noise bed is the feeling."
 *
 * The rule this file exists to protect is the one §4 states outright:
 * **being loud makes you deaf.** That is a *mix* behaviour, not a simulated
 * hydrophone limitation — detection maths is untouched, and the server does
 * not know this module exists. A player at SIG 80 is, correctly, having
 * trouble hearing, and they feel the cost of noise before they understand it.
 *
 * Which makes the world-bus attenuation below load-bearing rather than
 * flavour: remove it and the economy of noise stops being felt at all.
 */

import { LID, SILENT_RUNNING } from '@echoes/shared';

/**
 * What a band is made of — §4's second column, as levels inside the bed.
 *
 * The bed used to be two things at every SIG, filtered noise and a 44 Hz tone,
 * turned up. The table names six, and the differences between the rows are the
 * readout: a player hears *which band they are in* and not only how loud they
 * are (#2229).
 */
export interface PlantLayers {
  /** Water along the hull: the noise under everything else. */
  water: number;
  /** "Drive hum enters, low harmonic." Absent below it, because it enters. */
  tone: number;
  /** "Machinery layer, rhythmic": one stroke, `rateHz` times a second. */
  stroke: number;
  /** "Cavitation": bubbles tearing off a screw driven too hard. */
  cavitation: number;
  /** "Structural rattle": plating with a resonance of its own, shaken. */
  rattle: number;
  /** "Hull creak": the boat settling, heard only while nothing else is running. */
  creaks: boolean;
}

/**
 * SPEC — §4's table. Each band gives the self bed's level and what it does to
 * the rest of the mix, as linear gains.
 *
 * The world-bus figures are the doc's decibels converted once, here, rather
 * than scattered as magic numbers: −3 dB is 0.708, −8 dB is 0.398.
 */
export interface SelfBand {
  /** Upper bound of the band, inclusive. */
  maxSig: number;
  /**
   * The SIG by which the band is all that the table says of it, for one that is
   * climbed into from the band below (`grown`). TUNABLE.
   */
  fullBy?: number;
  /** Level of the self-noise bed, linear. */
  selfGain: number;
  /** What the world bus is attenuated to while in this band, linear. */
  worldGain: number;
  /** Low-pass corner on the bed, Hz — the plant gets brighter as it works. */
  cutoffHz: number;
  /** Machinery layer: rhythmic content enters partway up the scale. */
  rateHz: number;
  /** What the band is made of. TUNABLE; which layers it has is SPEC. */
  layers: PlantLayers;
  /** Label, for the HUD's visual equivalent (§11). */
  label: string;
}

export const SELF_BANDS: readonly SelfBand[] = [
  {
    maxSig: 15,
    selfGain: 0.18,
    worldGain: 1,
    cutoffHz: 300,
    rateHz: 0,
    layers: { water: 2.7, tone: 0, stroke: 0, cavitation: 0, rattle: 0, creaks: true },
    label: 'hull creak',
  },
  {
    maxSig: 40,
    selfGain: 0.32,
    worldGain: 1,
    cutoffHz: 340,
    rateHz: 0,
    layers: { water: 1.6, tone: 0.38, stroke: 0, cavitation: 0, rattle: 0, creaks: false },
    label: 'drive hum',
  },
  {
    maxSig: 65,
    fullBy: 55,
    selfGain: 0.52,
    // −3 dB. "You are starting to drown yourself out."
    worldGain: 0.708,
    cutoffHz: 620,
    rateHz: 2.2,
    layers: { water: 0.6, tone: 0.36, stroke: 0.95, cavitation: 0, rattle: 0, creaks: false },
    label: 'machinery',
  },
  {
    maxSig: 100,
    fullBy: 85,
    selfGain: 0.78,
    // −8 dB. The contact band is partially masked, on purpose.
    worldGain: 0.398,
    cutoffHz: 1100,
    rateHz: 3.4,
    layers: { water: 0.6, tone: 0.36, stroke: 0.95, cavitation: 0.22, rattle: 0.5, creaks: false },
    label: 'full plant',
  },
];

/**
 * Silent Running inverts the whole scale (§4).
 *
 * "The world gets louder because you got quieter, and the first time a player
 * toggles it the map audibly fills with things that were always there. That
 * moment is the sales pitch for the entire system." So these two numbers are
 * not a polish pass — they are the demonstration the mechanic makes of itself.
 */
export const SILENT_MIX = {
  /** −18 dB on the self bus. */
  SELF_GAIN: 0.126,
  /** +6 dB on the world bus. */
  WORLD_GAIN: 1.995,
  /** Seconds to cross-fade, so the reveal is felt as a change, not a cut. */
  RAMP_S: 0.6,
} as const;

/**
 * How far the whole bed sits below its authored levels, linear (#663).
 *
 * One number applied to every band and to Silent Running, rather than four
 * rewritten gains, because §4's *scale* is the specified thing and its
 * absolute level is not. The table above still says what §4 says — the steps
 * between the bands, the shape of the climb — and this says how loud the
 * bottom of it is, which is a question §4 never answers and a phone speaker
 * answers very differently from a desk.
 *
 * -4 dB, and the figure is arithmetic rather than taste. Measured through
 * MASTER_GAIN (tools/audio-meter), the bed at full plant read -17.6 LUFS
 * integrated — §12's target for the *entire mix*, reached by one continuous
 * layer with the contact bus, the world bus and the exposure strike still to
 * come. Summing the same measurement's figures for a loud moment — full plant,
 * seven contacts, the tuned bed and the residue under §4's own -8 dB world
 * attenuation — put the mix at -15.8 LUFS, and -4 dB on the bed alone puts
 * that sum at -18.1. That is the whole of the arithmetic.
 *
 * It is applied to Silent Running too, and it has to be: SILENT_MIX.SELF_GAIN
 * is an absolute level rather than a relative one, so trimming the bands
 * without trimming it would eventually have running silent come out *louder*
 * than sitting still — which would inarguably be the single worst bug in this
 * file.
 *
 * What this does not touch is the world-bus column, which is SPEC: §4's -3 dB
 * and -8 dB are how being loud makes you deaf, and deafness is a ratio. The
 * bed getting quieter does not make it a smaller share of what you can hear.
 */
export const BED_TRIM = 0.63;

/**
 * Whether a force that has given up its noise is in fact quiet — §4.
 *
 * Silent Running and a cut drive are postures, and neither hushes a hull that is
 * loud for another reason: a stopped one still fires, sings and dives
 * (docs/systems-echo.md §6). Without another reason every hull in either is at 8
 * or under, so one over the quietest band is doing something, and is mixed as
 * what it is doing.
 */
export function isQuiet(posture: boolean, sig: number): boolean {
  return posture && sig <= SELF_BANDS[0]!.maxSig;
}

export function bandFor(sig: number): SelfBand {
  for (const band of SELF_BANDS) {
    if (sig <= band.maxSig) return band;
  }
  return SELF_BANDS[SELF_BANDS.length - 1]!;
}

/**
 * The mix your own noise produces: what your bed sounds like, and what it
 * costs you in hearing.
 *
 * Pure, so the whole of §4 is assertable without an AudioContext — including
 * the inversion, which is the part a refactor is most likely to get subtly
 * backwards.
 */
export interface SelfMix {
  selfGain: number;
  worldGain: number;
  cutoffHz: number;
  rateHz: number;
  layers: PlantLayers;
  label: string;
}

export function selfMixFor(sig: number, silentRunning: boolean): SelfMix {
  const band = bandFor(sig);
  if (silentRunning) {
    return {
      selfGain: SILENT_MIX.SELF_GAIN * BED_TRIM,
      worldGain: SILENT_MIX.WORLD_GAIN,
      // Running silent is not merely quiet, it is *narrow*: the plant is shut
      // down to the hull, so the bed loses its top as well as its level.
      cutoffHz: SELF_BANDS[0]!.cutoffHz,
      rateHz: 0,
      // And empty: a hull holding its breath does not creak either. What is
      // left is the water going past, so the ear is free for the ocean.
      layers: { ...SELF_BANDS[0]!.layers, creaks: false },
      label: 'silent running',
    };
  }
  const { selfGain, cutoffHz, layers } = grown(band, sig);
  return {
    selfGain: selfGain * BED_TRIM,
    worldGain: band.worldGain,
    cutoffHz,
    rateHz: band.rateHz,
    layers,
    label: band.label,
  };
}

/**
 * The plant of a fleet with a hull holding a tone in it — §4, "A held tone". It does not
 * creak, since something is running, and it goes by a name of its own so that the bed
 * crosses over when the tone starts and again when it stops.
 */
export function underTone(mix: SelfMix): SelfMix {
  return { ...mix, layers: { ...mix.layers, creaks: false }, label: `${mix.label}, under a tone` };
}

/** How much of the cavitation and the rattle is there at full plant's lower edge. TUNABLE. */
const ROAR_AT_FIRST = 0.25;

/**
 * A band that is climbed into: the one below it at its lower edge, and all that the
 * table says of it by `fullBy`.
 *
 * The last two are, because they are the two edges a fleet stands on with no fight on
 * and nobody meaning it to. A harvester sails at 40 and cuts at 45, and a Consortium
 * fleet is at 64 for a Caisson in it and at 68 for as long as a harvester cuts at
 * Overburden. Stepped over, either moved the whole mix by 4 to 6 dB, every few seconds
 * (#2229). What a band brings with it is there at its edge, so which row of the table
 * it is, is still heard: the strokes, and the first of the cavitation and the rattle.
 * The water and the label turn there too.
 */
function grown(band: SelfBand, sig: number): Pick<SelfBand, 'selfGain' | 'cutoffHz' | 'layers'> {
  const below = SELF_BANDS[SELF_BANDS.indexOf(band) - 1];
  if (band.fullBy === undefined || below === undefined) return band;
  const way = Math.min(1, (sig - below.maxSig) / (band.fullBy - below.maxSig));
  const roar = ROAR_AT_FIRST + (1 - ROAR_AT_FIRST) * way;
  return {
    selfGain: below.selfGain + (band.selfGain - below.selfGain) * way,
    cutoffHz: below.cutoffHz * (band.cutoffHz / below.cutoffHz) ** way,
    layers: {
      ...band.layers,
      cavitation: band.layers.cavitation * roar,
      rattle: band.layers.rattle * roar,
    },
  };
}

/**
 * The Lid, as a mix — docs/audio-direction.md §4, "The Lid".
 *
 * SPEC for the shape, TUNABLE for the levels. The shape is the decision: a
 * texture whose level rises with the grace *spent*, so the rise is the
 * countdown, and a pulse that only starts once the bleed does.
 *
 * Deliberately thin and high. The self bed already owns the low band, and the
 * doc reserves the low band for a crush cue that does not exist yet — the two
 * are opposite instructions and may not be built from the same material.
 */
export const SOUR_MIX = {
  /** TUNABLE — peak texture level while merely souring, linear. */
  GRACE_GAIN: 0.16,
  /** TUNABLE — level once the hull is bleeding. Audibly a different state. */
  BLEED_GAIN: 0.3,
  /** TUNABLE — band-pass centre, Hz. Above the bed's top cutoff (1,100 Hz). */
  CENTRE_HZ: 1900,
  /** SPEC — §4's table: the bleed pulses at 0.6 Hz, the grace does not pulse. */
  BLEED_RATE_HZ: 0.6,
  /** TUNABLE — seconds to ramp the texture, so drifting in is not an onset. */
  RAMP_S: 1,
} as const;

/**
 * What the Lid sounds like, given the worst sour exposure in the fleet.
 *
 * Worst and not per-hull: twelve stacked textures would be mud, and the
 * question this answers is "is my force in the sour", not "how is hull seven".
 *
 * `sourS` is seconds accrued, straight off `OwnUnit.sourS` — the server's
 * number, not a client-side clock, so the sound and the card count the same
 * grace down. Bleeding is `>= LID.GRACE_S`, the same comparison the HUD's
 * `SOUR — BLEEDING` line makes, so the ear and the words cannot disagree.
 */
export interface SourMix {
  /** Texture level, linear. Zero when no hull has any sour on it. */
  gain: number;
  /** Pulse rate, Hz. Zero while the grace is still running. */
  rateHz: number;
  /** True once the worst hull is past its grace. Drives the HUD label too. */
  bleeding: boolean;
}

export function sourMixFor(sourS: number): SourMix {
  if (sourS <= 0) return { gain: 0, rateHz: 0, bleeding: false };
  if (sourS >= LID.GRACE_S) {
    return { gain: SOUR_MIX.BLEED_GAIN, rateHz: SOUR_MIX.BLEED_RATE_HZ, bleeding: true };
  }
  // Linear in the grace *spent*. A hull twelve seconds into its twenty is
  // louder than one three seconds in, which is the countdown made audible.
  return { gain: SOUR_MIX.GRACE_GAIN * (sourS / LID.GRACE_S), rateHz: 0, bleeding: false };
}

/** SPEC — §4's table: the bite is 1.5 s, and it descends. */
export const SOUR_BITE_S = 1.5;

/**
 * How long the break-silence transient lasts, seconds.
 *
 * Matched to the simulation's own spike duration rather than chosen: the sound
 * and the SIG penalty are the same event, and a mix that finished before the
 * cost did would be lying about how long the player is exposed.
 */
export const BREAK_SILENCE_S = SILENT_RUNNING.BREAK_SILENCE_DURATION_S;
