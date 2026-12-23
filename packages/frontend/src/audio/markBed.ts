/**
 * Echo Marks, as sound — docs/audio-direction.md §6.
 *
 * "Echo Marks are residue, not presence, and the mix must say so. Their rule
 * is simple: **no transients.** A mark's sound is reverb-only — the tail of an
 * event with the event removed, band-limited to 120-800 Hz, and always at
 * least 6 dB below the live contact bus."
 *
 * That rule is why this is four continuous beds rather than one voice per
 * mark. A voice per mark would have onsets, and an onset is a transient: the
 * moment a scout drifted into range of a ninety-second-old battle site, the
 * mix would announce it like a detection. The past does not announce itself.
 *
 * The doc also names the failure mode in both directions: "If a player can
 * mistake a mark for a contact, the mark is mixed wrong. If a player can
 * mistake a mark for *nothing*, it is mixed wrong in the other direction, and
 * the scouting economy dies."
 */

import { EchoMarkKind } from '@echoes/shared';
import { Layer, perBlock } from './layer.ts';
import { BUTTERWORTH_DB, createDrift, createWideNoise } from './noise.ts';

/** SPEC — §6. The band residue is confined to. */
const BAND = { lowHz: 120, highHz: 800 } as const;

/**
 * Ceiling on the residue, all of it together, as a linear gain.
 *
 * §6 requires marks sit "at least 6 dB below the live contact bus", and the
 * place that is hardest to keep is where the water opens, which lifts everything on
 * this bus by 6 and a contact that is no longer news by 5 (§4). The margin is this
 * number's alone, and it is set by what it measures (tools/audio-meter, `residue:*`):
 * about 7 under such a contact at Tier 1, and about 4 under the faintest there is in
 * clear water, made out better and six kilometres off. The hum by itself is the
 * tightest, and over a few minutes it leaves half a decibel to spare, so this cannot go
 * up. It used to lean on the contact duck, which held while the duck was on for the
 * whole of a match and is no longer (#2229).
 */
export const MARK_CEILING = 0.125;

/**
 * How soon residue is all there is to hear of it, per mark. TUNABLE.
 *
 * One mark at full strength is nine tenths of the ceiling, and a battle site as it
 * is met, at about a fifth, is two fifths of it. §6 has two failures in it, and a
 * ceiling low enough that a pile of them is never a contact would, on a gentler
 * curve, make one of them nothing.
 */
const FULLNESS = 2.5;

/**
 * Each kind's level from the residue in earshot, linear.
 *
 * Saturating rather than linear: three faint marks and one strong one should not
 * sound the same, but ten should not be three times four. And one ceiling over
 * the four of them, on the sum law for sources that are not in phase (engine.ts,
 * `crowdGain`): a razed base leaves wreck, battle and wake in one place, and it is
 * their sum that has to stay under the contact standing in them.
 */
export function markLevels(
  intensityByKind: ReadonlyMap<EchoMarkKind, number>
): Map<EchoMarkKind, number> {
  const shares = new Map<EchoMarkKind, number>();
  let power = 0;
  for (const [kind, total] of intensityByKind) {
    const share = 1 - Math.exp(-FULLNESS * total);
    shares.set(kind, share);
    power += share * share;
  }
  const room = MARK_CEILING / Math.max(1, Math.sqrt(power));
  return new Map([...shares].map(([kind, share]) => [kind, share * room]));
}

/**
 * Seconds to reach a new level.
 *
 * Long, and that is the whole point. Anything fast enough to be perceived as
 * an onset would be a transient, and §6 forbids transients outright.
 */
const RAMP_S = 2.5;

/**
 * The groan — §6's "slow settling groan, descending". TUNABLE.
 *
 * It has to go down for three minutes without arriving, and without ever
 * starting again, because a start is a transient. So it is a scale that falls
 * for ever: notes spread evenly down the band, each fading in at the top of it
 * and out at the bottom, so there is always one leaving and one coming and the
 * whole of it is always sinking. It stops short of 160 Hz, which §6's band goes
 * under and §10 keeps for contacts.
 */
export const GROAN = { TOP_HZ: 640, FOOT_HZ: 170, FALL_S: 27, NOTES: 3, LEVEL: 0.15 } as const;

/** One note of the groan at an instant: its pitch, and how much of it there is, 0-1. */
export function groanAt(note: number, now: number): { hz: number; level: number } {
  const fallen = (now / GROAN.FALL_S + note / GROAN.NOTES) % 1;
  return {
    hz: GROAN.TOP_HZ * Math.pow(GROAN.FOOT_HZ / GROAN.TOP_HZ, fallen),
    level: Math.sin(Math.PI * fallen) ** 2,
  };
}

/** How often a ring comes and goes, a second. Slow enough that none of them arrives. */
const RING_TURN_HZ = 0.35;

interface Bed {
  layer: Layer;
  sources: (AudioBufferSourceNode | OscillatorNode)[];
  /** The groan's notes, on the one bed that has them. */
  notes: { osc: OscillatorNode; gain: GainNode }[];
}

interface Voicing {
  /**
   * What brings the kind to the same loudness as the others, linear.
   *
   * One ceiling over four voicings is four loudnesses: a narrow band keeps a
   * twentieth of the noise it is given. Measured as they were written they lay
   * 15 to 23 dB under a contact, where §6 asks for six and warns of a mark
   * mistaken "for *nothing*" (#2229).
   */
  level: number;
  /** The noise in it: where it sits and how narrow. */
  centreHz: number;
  q: number;
  /** The notes in it, each coming and going on its own. Every one inside §6's band. */
  ringsHz: readonly number[];
  ringLevel: number;
  /** Whether it settles (`GROAN`). */
  settles: boolean;
}

/** Voicing per kind — §6's table, as synthesis rather than samples. TUNABLE. */
export const VOICING: Record<EchoMarkKind, Voicing> = {
  // "Overlapping metallic decay, no strikes." Hull plate still ringing: modes
  // that are no chord, swelling and dying across each other. None is within a few
  // hertz of a note of the hum: a battle over a field being worked is both at once,
  // and two steady notes that close are one that beats, which is the Consortium's (§8).
  [EchoMarkKind.Battle]: {
    level: 1.15,
    centreHz: 620,
    q: 3.2,
    ringsHz: [353, 431, 611, 742],
    ringLevel: 0.05,
    settles: false,
  },
  // "Slow settling groan, descending." Low and wide, with the groan through it.
  [EchoMarkKind.DestroyedStructure]: {
    level: 0.88,
    centreHz: 180,
    q: 1.1,
    ringsHz: [],
    ringLevel: 0,
    settles: true,
  },
  // "Steady, tonal, unhurried — the sound of someone else's economy." Four
  // harmonics of a 97 Hz machine that is not itself here: 97 is the contacts'
  // (§10), and it stood in this table behind a filter that took it straight back
  // out. Two of the four are clear of the player's own hull, which at rest would
  // hide a field being worked if there were only the lower two.
  [EchoMarkKind.IndustrialHum]: {
    level: 0.6,
    centreHz: 300,
    q: 6,
    ringsHz: [194, 291, 582, 776],
    ringLevel: 0.12,
    settles: false,
  },
  // A wake is churned water closing again: bright, wide, and atonal — the
  // least *settled* residue in the game, because it is the newest. No tone at
  // all, so it never reads as a machine the way the hum does.
  [EchoMarkKind.TorpedoWake]: {
    level: 1.2,
    centreHz: 740,
    q: 0.9,
    ringsHz: [],
    ringLevel: 0,
    settles: false,
  },
};

export class MarkBed {
  private readonly beds = new Map<EchoMarkKind, Bed>();
  private stopped = false;

  constructor(context: AudioContext, destination: AudioNode) {
    for (const kind of [
      EchoMarkKind.Battle,
      EchoMarkKind.DestroyedStructure,
      EchoMarkKind.IndustrialHum,
      EchoMarkKind.TorpedoWake,
    ]) {
      this.beds.set(kind, this.build(context, destination, VOICING[kind]));
    }
  }

  private build(context: AudioContext, destination: AudioNode, voicing: Voicing): Bed {
    // Noise of its own. Four filters on one noise are in phase where they overlap,
    // and `markLevels` adds them as sounds that are not.
    const { out: noise, sources } = createWideNoise(context);
    const layer = new Layer(context, destination);
    const level = context.createGain();
    level.gain.value = voicing.level;

    // Everything in a bed goes through both edges of §6's band, 120-800 Hz: a
    // single bandpass at low Q leaks well past it.
    const cut = context.createBiquadFilter();
    cut.type = 'highpass';
    cut.frequency.value = BAND.lowHz;
    cut.Q.value = BUTTERWORTH_DB;
    const cap = context.createBiquadFilter();
    cap.type = 'lowpass';
    cap.frequency.value = BAND.highHz;
    cap.Q.value = BUTTERWORTH_DB;
    cut.connect(cap).connect(level).connect(layer.level);

    const bed: Bed = { layer, sources: [...sources], notes: [] };

    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = voicing.centreHz;
    filter.Q.value = voicing.q;
    noise.connect(filter).connect(cut);

    for (const hz of voicing.ringsHz) {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = hz;
      const ring = context.createGain();
      ring.gain.value = voicing.ringLevel;
      const drift = createDrift(context, RING_TURN_HZ);
      if (drift !== null) {
        const depth = context.createGain();
        depth.gain.value = voicing.ringLevel;
        drift.connect(depth).connect(ring.gain);
        bed.sources.push(drift);
      }
      osc.connect(ring).connect(cut);
      osc.start();
      bed.sources.push(osc);
    }

    if (voicing.settles) {
      for (let note = 0; note < GROAN.NOTES; note++) {
        const osc = context.createOscillator();
        osc.type = 'triangle';
        perBlock(osc.frequency);
        const share = context.createGain();
        share.gain.value = 0;
        osc.connect(share).connect(cut);
        osc.start();
        bed.sources.push(osc);
        bed.notes.push({ osc, gain: share });
      }
    }
    return bed;
  }

  /**
   * Set each bed from the residue the player can currently read.
   *
   * Takes summed intensity per kind rather than a mark list: the bed is "how
   * much of the past is around me", not "where each piece of it is". Position
   * belongs to the marks on screen, which is where §11 wants it — a bed that
   * panned would be claiming a bearing the mark layer never resolved.
   */
  update(intensityByKind: ReadonlyMap<EchoMarkKind, number>, now: number): void {
    if (this.stopped) return;
    const levels = markLevels(intensityByKind);
    for (const [kind, bed] of this.beds) {
      bed.layer.aim(levels.get(kind) ?? 0, now, RAMP_S / 3);
      if (!bed.layer.rendered) continue;
      bed.notes.forEach((note, i) => {
        // Aimed a tick ahead along a curve that takes half a minute, so what is
        // heard is the curve. A note's return to the top is made while it is
        // silent, which is the only place it could be made.
        const { hz, level: share } = groanAt(i, now);
        if (hz > note.osc.frequency.value * 1.5) note.osc.frequency.setValueAtTime(hz, now);
        else note.osc.frequency.setTargetAtTime(hz, now, 0.1);
        note.gain.gain.setTargetAtTime(share * GROAN.LEVEL, now, 0.1);
      });
    }
  }

  stop(now: number): void {
    if (this.stopped) return;
    this.stopped = true;
    const sources: (AudioBufferSourceNode | OscillatorNode)[] = [];
    for (const bed of this.beds.values()) {
      bed.layer.aim(0, now, 0.4);
      sources.push(...bed.sources);
    }
    for (const source of sources) {
      try {
        source.stop(now + 1.5);
      } catch {
        // Already stopped.
      }
    }
  }
}
