/**
 * Tuned water — docs/audio-direction.md §9, "Tuned water".
 *
 * Every other bed in this directory is a *colour*: the biome voicings filter
 * contacts, the mark bed is band-limited residue, the self bed is plant noise.
 * The Resonance Fields are the first water in the bible with a **pitch** in
 * them — "crystal formations resonate under any pressure change, so the whole
 * region sounds faintly and never quite settles"
 * (docs/mission-aptitude.md §7) — and a pitch is a different problem for the
 * mix rather than a bigger version of an old one. A colour cannot be out of
 * tune. This one can, and the whole of the Standing Wave's warning
 * (docs/mission-standing-wave.md §8) is built on it being able to be.
 *
 * Four parts, and the last two are the ones that carry information:
 *
 * - the **root** and its **fifth**, which is the canyon, and is what the
 *   Order named the ground for;
 * - the **third**, which arrives where the formation rises around the
 *   listener — a chapter-house is cut into the crystal that stands proudest of
 *   its slope, so the Third's own water is the one that sounds like a chord —
 *   or in the rooms of a house its map names, as the First's does (#2466);
 * - the **corridor**, a second fifth placed over the canyon's own, panned
 *   between the two nodes holding it, which is a Standing Wave heard as the
 *   thing the ground was already ringing at, made louder and given a bearing
 *   the Fields never had;
 * - and that corridor's **flat**, when a node holding it is being shot.
 *
 * The flat is on the corridor's fifth alone and never on the canyon's. That is
 * not a mixing convenience, it is what is physically happening: the ground goes
 * on ringing true and the player's instrument stops agreeing with it, so what
 * the player hears is the *beat* between the two — around 9 Hz at the moment
 * the node crosses 40%, widening as it falls. §8 promises that "a player is
 * never told that their kill-line is failing by seeing a health bar; they are
 * told by hearing it go flat", and a beating pair of sustained tones is the
 * most unmissable way that sentence can be true.
 *
 * Everything here is pure except `TunedBed`, for the reason `selfNoise.ts`
 * gives: the decisions are the doc, so they are assertable without an
 * AudioContext.
 */

import { STANDING_WAVE } from '@echoes/shared';
import { Layer, perBlock } from './layer.ts';
import { createDrift } from './noise.ts';
import type { RegionMix } from './region.ts';
import { screenPan } from './screenPan.ts';

/**
 * SPEC — docs/audio-direction.md §9, "Tuned water".
 *
 * The pitches are *just*, not tempered, and the reason is
 * docs/mission-aptitude.md §1: a chapter-house is "a physical instrument tuned
 * over generations", and nothing tuned by ear over generations lands on equal
 * temperament. So the fifth is exactly 3:2 and the third exactly 5:4, which
 * also gives "goes flat" a number to be measured against.
 */
export const TUNED = {
  /**
   * The root, Hz. Above §6's 800 Hz mark ceiling and far above the 40–160 Hz
   * band §10 reserves for contacts permanently — the crystal is the one
   * ambience in the game with a pitch, and it may not be in the band the
   * things it is water *for* speak in. 880 is also where the port's cold
   * partials start (§10, "The port"), which is deliberate: it is the register
   * this game has already decided crystal sounds in.
   */
  ROOT_HZ: 880,
  /** A just perfect fifth. The interval the Fifth is named for. */
  FIFTH_RATIO: 3 / 2,
  /** A just major third — the chapter-house's chord, over the canyon's dyad. */
  THIRD_RATIO: 5 / 4,
  /**
   * Ceiling on the bed, linear, on the world bus. TUNABLE; the *order* is SPEC.
   *
   * §9 wants the water 12 dB under the contacts it carries and no louder than the
   * memory of them: the ocean is the least urgent true thing in the mix, and it
   * is still true. This figure used to be got by halving `MARK_CEILING`, which
   * compares a gain on two pure tones with a gain on a band of noise. As
   * loudness it came out the other way round: in full crystal the bed was level
   * with a contact, over it under Silent Running, and 17 dB over the residue
   * (#2229). So it is set by what it measures, and tools/audio-meter's crystal cases
   * are what hold it.
   */
  CEILING: 0.009,
  /** The fifth, as a fraction of the root. A fifth is colour on a root. */
  FIFTH_LEVEL: 0.7,
  /** The third, likewise, and quieter again — it is the rarest of the three. */
  THIRD_LEVEL: 0.55,
  /**
   * Ceiling on the corridor voice, linear — 10 dB of gain over the water it is
   * written into, and under a contact arriving.
   *
   * The corridor is the player's own instrument and §8 makes it a warning, so
   * it may not be as quiet as the ground. It may not be louder than a contact
   * either: a kill-line failing is worth knowing and a hull arriving is worth
   * more. It came down with the bed, for the bed's reason, and by less: the ground
   * has only to be there, and this has to be noticed.
   */
  CORRIDOR_CEILING: 0.028,
  /**
   * How loud a failing corridor's own true fifth is, as a share of the corridor.
   *
   * The flat is heard as a beat against a fifth that is not flat, and until
   * #2229 the only one was the canyon's: off crystal, which is most water, the
   * warning was a slow quarter-tone slide with nothing to judge it by. So a line
   * that is failing carries the note it should be, for as long as it is failing.
   */
  TRUE_LEVEL: 0.6,
  /**
   * Range at which the corridor voice reaches zero, metres. TUNABLE.
   *
   * Long, because the corridor carries at
   * `STANDING_WAVE.CORRIDOR_PF` — docs/mission-standing-wave.md §1 calls it a
   * megaphone pointed at the bottom of the Rift, and a megaphone you can only
   * hear from inside is not one. Four kilometres covers most of a mission map
   * and still leaves the far corner of one quiet.
   */
  CORRIDOR_RANGE_M: 4000,
  /**
   * Cents the corridor's fifth is dragged flat at the instant a paired node
   * crosses `STANDING_WAVE.DETUNE_HP_FRACTION`. SPEC — §9.
   *
   * Twelve, because the crossing has to be *audible as a crossing* rather than
   * as the start of a slow slide from nothing. Twelve cents against the bed's
   * true fifth beats at about 9 Hz — a warble nobody mistakes for the water,
   * arriving on the tick the node drops under 40%.
   */
  DETUNE_FLOOR_CENTS: 12,
  /**
   * Cents flat at zero hull. SPEC — §9. A quarter-tone.
   *
   * A quarter-tone is the widest error that is still unambiguously *this
   * interval, wrong*. Anything narrower reads as beating and nothing more;
   * anything wider reads as a different interval — the party having retuned
   * rather than the party being shot — and §8's sentence needs the player to
   * hear a fifth failing, not a tritone arriving.
   */
  DETUNE_MAX_CENTS: 50,
  /**
   * What a failing line is worth against a whole one as loud (`worthHearing`).
   * TUNABLE: four is 12 dB, so one is chosen while it is within that of the best.
   */
  FAILING_WORTH: 4,
  /**
   * Metres of rise at which the chapter-house's third is fully in. TUNABLE,
   * but two maps author the same number: the Third's Approach stands 250 m over
   * the Fields around it (`outer-formations`), and the North Gallery stands
   * 250 m over the defile (`the-fifth`). The chord is therefore the Third's
   * country on both without either map being asked to say so. Crystal that rises
   * by less has a part of it, and flat crystal none.
   */
  CHORD_FULL_RISE_M: 250,
  /**
   * Radius the bed samples the ground over, metres. TUNABLE.
   *
   * "How much crystal is around me" is a question about the water within
   * earshot, not about the cell under the cursor — one cell would make the bed
   * flicker as the camera crossed a boundary, which is the one thing an
   * ambient bed must never do.
   */
  EAR_RADIUS_M: 1000,
  /**
   * Seconds to reach a new bed level. Long, for §6's reason restated: the bed
   * is the ocean, and an ocean with an onset is a contact.
   */
  RAMP_S: 2.5,
  /**
   * Seconds to reach a new corridor level. Shorter — a corridor closing is an
   * event, and the player caused it — but still far too slow to read as a
   * transient.
   */
  CORRIDOR_RAMP_S: 0.8,
  /**
   * Seconds the flat takes to arrive. It is a slide, not a step: §8 wants the
   * line heard *failing*, and a step would report a threshold instead.
   */
  DETUNE_RAMP_S: 1.5,
  /**
   * §9's "slow phase drift": how far a note's two sides wander, in cents, how
   * many times a second they turn, and how much of the note they are. This is
   * aptitude §7's "never quite settles".
   *
   * The sides wander and the middle of the note does not, and that is what keeps
   * the water's unrest from being taken for a line going flat. The whole note
   * used to sway, four cents, which against a line holding perfectly still is
   * the same slow beat a failing one makes, and as deep (#2229). It is also what
   * keeps the note in a mono mix, where the two sides are one sound and cancel.
   */
  DRIFT_CENTS: 4,
  DRIFT_HZ: 0.07,
  SIDE_LEVEL: 0.3,
} as const;

/** A standing corridor the client can resolve, reduced to what the bed needs. */
export interface CorridorReading {
  /** Stereo position of the line's midpoint, already resolved by the renderer. */
  pan: number;
  /** Range from the ear to that midpoint, metres. */
  rangeM: number;
  /**
   * Worst hull fraction across the two nodes holding it, 0-1.
   *
   * Worst and not a mean, for the reason `SelfAudioFrame.sourS` is a peak: the
   * question the sound answers is "is this line failing", and one node at 30%
   * fails it whatever the other one reads.
   */
  hpFraction: number;
}

/** One node the client can see well enough to hear a corridor by. */
export interface TunedNode {
  x: number;
  y: number;
  /** Metres, for the pan alone: in flight the ear is above it or below it. */
  depth: number;
  /** Hull remaining, 0-1. */
  hpFraction: number;
}

/** Where across the picture a place is heard, by its offset from the ear and its depth, metres. */
export type PanAt = (dx: number, dy: number, depthM: number) => number;

/**
 * The strongest corridor a pool of nodes can be read as holding, or null.
 *
 * **This is an inference, and it is worth being precise about what kind.**
 * `paired` is not on the wire and neither is the PF grid's corridor write, so
 * the client never learns that two Spires are a pair. What it has is the
 * geometry and the pairing rule
 * (docs/mission-standing-wave.md §13): a node pairs with the nearest
 * completed, unpaired node of the same commander within
 * `STANDING_WAVE.PAIR_RANGE_M` at the moment it completes, and a node holding
 * an interval sings at `sigActive`.
 *
 * **Two cases can sound a corridor that is not there, and both are worth
 * naming rather than discovering.** A *prebuilt* node never pairs — the pass
 * offers a partner only to a node it saw as a site first — so an authored
 * lattice (docs/mission-rim-deposits.md §4) whose nodes are lit by the depth
 * grant rather than by an interval reads as a line to this. And a node still
 * paired to a dead partner, with a third standing nearby, reads as a line to
 * the wrong pair. Both are the same root cause: `sigActive` means "the depth
 * grant is load-bearing **or** an interval is held" (docs/units.md), and the
 * client cannot tell those two apart.
 *
 * That is a bed voicing a fifth where a lattice stands, which is the cheap
 * direction for this to be wrong in — nothing here is an alarm, nothing here
 * fires a one-shot, and the panel's *sour* reading, which is the accessible
 * half, is server-resolved and unaffected.
 *
 * It leaks nothing either way. Own structures are the player's own, and the
 * enemy pool is Tier-4 tracks, which already carry position and hull; the
 * inference is arithmetic over facts the player was handed, which is what an
 * instrument is.
 *
 * Nodes must be one commander's. Pairing is per-commander, and a pool that
 * mixed two would sound a corridor nobody built.
 *
 * Which of several it picks is `worthHearing`'s.
 */
export function corridorFrom(
  nodes: readonly TunedNode[],
  ear: { x: number; y: number },
  /** The rule every other sound is panned by. Without one the ear faces north, on the ground. */
  panAt: PanAt = (dx, dy) => screenPan(dx, dy, 0)
): CorridorReading | null {
  let best: CorridorReading | null = null;
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i]!;
      const b = nodes[j]!;
      if (Math.hypot(a.x - b.x, a.y - b.y) > STANDING_WAVE.PAIR_RANGE_M) continue;
      const dx = (a.x + b.x) / 2 - ear.x;
      const dy = (a.y + b.y) / 2 - ear.y;
      const rangeM = Math.hypot(dx, dy);
      if (rangeM > TUNED.CORRIDOR_RANGE_M) continue;
      const reading: CorridorReading = {
        // On the screen's axis, as every pan is (`screenPan.ts`, #1324), and handed
        // the rule rather than what goes into it: a second copy here had no height
        // in flight (#2524). Full authority, because a corridor's ends are an own
        // structure or a Tier-4 track and both are exact.
        pan: panAt(dx, dy, (a.depth + b.depth) / 2),
        rangeM,
        hpFraction: Math.min(a.hpFraction, b.hpFraction),
      };
      best = worthHearing(best, reading);
    }
  }
  return best;
}

/** How much of its level a corridor has left at the ear, 0-1. */
function reachOf(line: CorridorReading): number {
  return clamp01(1 - line.rangeM / TUNED.CORRIDOR_RANGE_M);
}

/**
 * Which of two lines the bed voices: the loudest, with a failing one worth four
 * times what it is heard at.
 *
 * The question the sound answers is "is a line failing", so a failing line is
 * heard over a whole one that is nearer. It has to be able to be *heard*, though.
 * The flattest used to win outright, so a line with a scratch on it three and a
 * half kilometres off was voiced at a tenth of its level in place of the one
 * standing beside the player, and one past earshot silenced it (#2229).
 */
export function worthHearing(
  a: CorridorReading | null,
  b: CorridorReading | null
): CorridorReading | null {
  if (a === null || b === null) return a ?? b;
  const worth = (line: CorridorReading): number =>
    reachOf(line) * (flatCentsFor(line.hpFraction) > 0 ? TUNED.FAILING_WORTH : 1);
  return worth(b) > worth(a) ? b : a;
}

export interface TunedInputs {
  /**
   * Share of the water within `EAR_RADIUS_M` that is each biome, 0-1, in the
   * `Biome` enum's order — what the water itself is mixed from (`waterBed.ts`).
   * One sweep of the terrain answers both beds, so they cannot disagree about
   * where the ear is.
   */
  shares: readonly number[];
  /** Share of the water within `EAR_RADIUS_M` that is crystal, 0-1. */
  crystal: number;
  /** Metres the ground at the ear stands above the deepest crystal on the map. */
  riseM: number;
  /**
   * Whether the ear is in the chapter-house its map names (`houseOnMap`), and then the rise is
   * not asked. Absent where the map names none, which is nearly all of them.
   */
  inHouse?: boolean | undefined;
  /** The corridor the bed is voicing, or null when none is resolvable. */
  corridor: CorridorReading | null;
  /**
   * The best corridor among the player's own nodes alone, or null.
   *
   * Carried beside the winner because the two halves outlive a picture
   * differently. Own structures are the player's to know with nothing ticking;
   * a tracked corridor is read off Tier-4 tracks, which fade off the chart. So
   * when the picture is let go (`AudioEngine.releasePicture`, #1332) the bed
   * falls back to this one and says no more than the chart.
   */
  ownCorridor: CorridorReading | null;
  /** What is heard of the places round the ear: whose water it is (`region.ts`). */
  region: Readonly<RegionMix>;
}

/** What the four voices are doing. Linear gains, and cents for the flat. */
export interface TunedMix {
  root: number;
  fifth: number;
  third: number;
  corridor: number;
  /** The corridor's own fifth, true, while the one above is flat (`TRUE_LEVEL`). */
  corridorTrue: number;
  corridorPan: number;
  /** Cents the corridor's fifth is flat. Zero when the line is whole. */
  flatCents: number;
}

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * How flat a corridor's fifth is, given the worst hull fraction holding it.
 *
 * Zero above the threshold, and the doc's floor *at* it rather than zero: a
 * flat that started from nothing would make the crossing inaudible, and the
 * crossing is the whole warning.
 */
export function flatCentsFor(hpFraction: number): number {
  const threshold = STANDING_WAVE.DETUNE_HP_FRACTION;
  if (hpFraction >= threshold) return 0;
  const fallen = clamp01((threshold - clamp01(hpFraction)) / threshold);
  return TUNED.DETUNE_FLOOR_CENTS + (TUNED.DETUNE_MAX_CENTS - TUNED.DETUNE_FLOOR_CENTS) * fallen;
}

/** Cents as a frequency ratio — the arithmetic the doc's numbers imply. */
export function centsToRatio(cents: number): number {
  return Math.pow(2, cents / 1200);
}

/** The three pitches of the bed, Hz. Exported so the doc's table is assertable. */
export const BED_HZ = {
  root: TUNED.ROOT_HZ,
  fifth: TUNED.ROOT_HZ * TUNED.FIFTH_RATIO,
  third: TUNED.ROOT_HZ * TUNED.THIRD_RATIO,
} as const;

/**
 * The whole rule, as one pure function.
 *
 * The bed scales with how much crystal is within earshot and nothing else: it
 * is the water, and the water does not know where the player is looking. The
 * corridor does not scale with crystal at all, because a standing corridor is
 * an *absolute* PF write (docs/mission-standing-wave.md §13, "a corridor
 * un-scatters its cells") — water that has been tuned by hand, which is
 * exactly as loud wherever it was laid.
 */
export function tunedMixFor(
  inputs: Omit<TunedInputs, 'ownCorridor' | 'shares' | 'region'>
): TunedMix {
  const crystal = clamp01(inputs.crystal);
  const bed = TUNED.CEILING * crystal;
  const chord =
    inputs.inHouse === undefined
      ? clamp01(inputs.riseM / TUNED.CHORD_FULL_RISE_M)
      : Number(inputs.inHouse);

  const corridor = inputs.corridor;
  let corridorLevel = 0;
  let corridorPan = 0;
  let flatCents = 0;
  if (corridor !== null) {
    corridorLevel = TUNED.CORRIDOR_CEILING * reachOf(corridor);
    corridorPan = Math.max(-1, Math.min(1, corridor.pan));
    flatCents = flatCentsFor(corridor.hpFraction);
  }

  return {
    root: bed,
    fifth: bed * TUNED.FIFTH_LEVEL,
    third: bed * TUNED.THIRD_LEVEL * chord,
    corridor: corridorLevel,
    corridorTrue: flatCents > 0 ? corridorLevel * TUNED.TRUE_LEVEL : 0,
    corridorPan,
    flatCents,
  };
}

/** One note of the bed: the layer it is driven by, and what is behind it. */
interface Voice {
  layer: Layer;
  oscs: OscillatorNode[];
}

/** Where a note's two sides stand. Width, and the same on both, so it is nowhere. */
const SIDE = 0.7;

/**
 * The Web Audio side. A handful of sine oscillators and the walks that unsettle
 * them, held for the match, moved only by `update` and rendered only where
 * there is crystal or a corridor to hear.
 *
 * Sines rather than anything filtered because §8's Knight row is "pure tone —
 * crystal, sustained, harmonic", and this is that material as the ground
 * rather than as a hull. Built at unlock rather than on first crystal, so the
 * cost is out of the tick entirely.
 *
 * Each of the canyon's notes is three: one that holds, and a fainter one to
 * either side of it, each wandering a few cents on its own. That is §9's
 * "diffuse, unlocatable" and its "never quite settles": as one sine apiece in the
 * middle of the head the bed held its level to within a twentieth of a decibel,
 * which is a tone and not water (#2229).
 */
export class TunedBed {
  private readonly root: Voice;
  private readonly fifth: Voice;
  private readonly third: Voice;
  private readonly corridor: Voice;
  private readonly corridorTrue: Voice;
  private readonly corridorPanner: StereoPannerNode;
  private readonly walks: AudioBufferSourceNode[] = [];
  private stopped = false;

  constructor(
    private readonly context: AudioContext,
    destination: AudioNode
  ) {
    this.root = this.note(BED_HZ.root, destination);
    this.fifth = this.note(BED_HZ.fifth, destination);
    this.third = this.note(BED_HZ.third, destination);

    // The corridor is the one voice with a bearing in it, so it is the one
    // voice with a panner to move. The bed itself never pans: §9 calls the
    // Fields "diffuse, unlocatable", and a bed that panned would be claiming a
    // direction the water is defined by not having.
    const panner = context.createStereoPanner();
    perBlock(panner.pan);
    panner.connect(destination);
    this.corridorPanner = panner;
    this.corridor = this.line(panner);
    this.corridorTrue = this.line(panner);
  }

  /** A note of the canyon: one oscillator that holds, and two at its sides that do not. */
  private note(hz: number, destination: AudioNode): Voice {
    const layer = new Layer(this.context, destination);
    const held = this.sine(hz);
    held.connect(layer.level);
    held.start();
    const oscs = [-SIDE, SIDE].map((pan) => {
      const osc = this.sine(hz);
      const walk = createDrift(this.context, TUNED.DRIFT_HZ);
      if (walk !== null) {
        const depth = this.context.createGain();
        depth.gain.value = TUNED.DRIFT_CENTS;
        walk.connect(depth).connect(perBlock(osc.detune));
        this.walks.push(walk);
      }
      const share = this.context.createGain();
      share.gain.value = TUNED.SIDE_LEVEL;
      const side = this.context.createStereoPanner();
      side.pan.value = pan;
      osc.connect(share).connect(side).connect(layer.level);
      osc.start();
      return osc;
    });
    return { layer, oscs: [held, ...oscs] };
  }

  /** The corridor's fifth, placed by the panner and perfectly still. */
  private line(destination: AudioNode): Voice {
    const layer = new Layer(this.context, destination);
    const osc = this.sine(BED_HZ.fifth);
    perBlock(osc.detune);
    osc.connect(layer.level);
    osc.start();
    return { layer, oscs: [osc] };
  }

  private sine(hz: number): OscillatorNode {
    const osc = this.context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = hz;
    return osc;
  }

  update(mix: TunedMix, now: number): void {
    if (this.stopped) return;
    const bedRamp = TUNED.RAMP_S / 3;
    const lineRamp = TUNED.CORRIDOR_RAMP_S / 3;
    this.root.layer.aim(mix.root, now, bedRamp);
    this.fifth.layer.aim(mix.fifth, now, bedRamp);
    this.third.layer.aim(mix.third, now, bedRamp);
    this.corridor.layer.aim(mix.corridor, now, lineRamp);
    this.corridorTrue.layer.aim(mix.corridorTrue, now, lineRamp);
    this.corridorPanner.pan.setTargetAtTime(mix.corridorPan, now, 0.12);
    // While there is a corridor to be flat, the length of its fade included. A
    // browser forgets a parameter's past as it renders it, and an oscillator out
    // of the graph is not rendered, so written on every tick it kept a match's
    // worth of them for the moment a corridor was first heard.
    if (!this.corridor.layer.rendered) return;
    // Negative: the interval goes *flat*. Web Audio's detune is already in
    // cents, which is the unit the doc states the figure in, so nothing here
    // converts anything.
    this.corridor.oscs[0]!.detune.setTargetAtTime(-mix.flatCents, now, TUNED.DETUNE_RAMP_S / 3);
  }

  stop(now: number): void {
    if (this.stopped) return;
    this.stopped = true;
    const voices = [this.root, this.fifth, this.third, this.corridor, this.corridorTrue];
    for (const voice of voices) voice.layer.aim(0, now, 0.4);
    for (const source of [...voices.flatMap((voice) => voice.oscs), ...this.walks]) {
      try {
        source.stop(now + 1.5);
      } catch {
        // Already stopped.
      }
    }
  }
}
