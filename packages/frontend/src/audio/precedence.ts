/**
 * The Precedence Law — docs/audio-direction.md §2.
 *
 * Two separate ideas share the name, and both live here because both are
 * about the same thing: what reaches the player first, and what wins when
 * several things want their attention at once.
 *
 * **In time.** The Echo Layer ticks at 5 Hz, so a detection can be 200 ms old
 * before the client learns of it. Within a tick the *ear must beat the eye*:
 * the first voice starts inside 30 ms, and the marks fade in behind it. Where one
 * tick brings several they are said in turn (`contactMixer.ts`, ARRIVAL_GAP_S), so
 * it is the contact worth most that the law is kept for. The fade-in is
 * not decoration — it is the budget that keeps the law true on a machine whose
 * audio device has its own output latency. A mark that pops instantly races
 * the sound and will sometimes win.
 *
 * The doc names the failure mode plainly: if the eye leads, players stop
 * listening within one match, the mix becomes ambience, and the Echo Layer
 * degrades into conventional fog of war with a nice soundtrack.
 *
 * **In level.** When several things sound at once, the order is fixed rather
 * than "whichever started last". Exposure outranks everything, because §5
 * makes it the loudest event in the game and §12 leaves headroom specifically
 * for it; contacts outrank self-noise, because contacts are the information
 * and self-noise is the atmosphere; music is last, always.
 */

/** Onset budget, in milliseconds after the snapshot is applied. */
export interface PrecedenceTiming {
  /** The first contact voice of a tick must have started by here. */
  VOICE_ONSET: number;
  /** The minimap mark may not begin to appear before here... */
  MINIMAP_FADE_START: number;
  /** ...nor reach full opacity before here. */
  MINIMAP_FADE_FULL: number;
  /** The world-space mark may not begin to appear before here. */
  WORLD_FADE_START: number;
}

/** SPEC — §2's table, in milliseconds after the snapshot is applied. */
export const PRECEDENCE_MS: PrecedenceTiming = {
  VOICE_ONSET: 30,
  MINIMAP_FADE_START: 150,
  MINIMAP_FADE_FULL: 400,
  WORLD_FADE_START: 250,
};

/**
 * Visual-first preset (§11): inverts the law so marks arrive at ≤ 30 ms and
 * audio follows. One toggle, no other behavioural change — which is why it is
 * a second table rather than a branch scattered through the renderer.
 */
export const VISUAL_FIRST_MS: PrecedenceTiming = {
  VOICE_ONSET: 30,
  MINIMAP_FADE_START: 0,
  MINIMAP_FADE_FULL: 30,
  WORLD_FADE_START: 0,
};

export type PrecedenceMode = 'ear-first' | 'visual-first';

export function precedenceTiming(mode: PrecedenceMode): PrecedenceTiming {
  return mode === 'visual-first' ? VISUAL_FIRST_MS : PRECEDENCE_MS;
}

/**
 * Opacity of a mark, given how long ago its snapshot was applied.
 *
 * Returns 0 before the fade starts, ramps linearly to 1, and stays there. The
 * renderer multiplies this into whatever alpha the tier already earned, so a
 * stale Tier-1 ghost fading out and a fresh Tier-1 mark fading in compose
 * rather than fight.
 */
export function markOpacity(ageMs: number, startMs: number, fullMs: number): number {
  if (ageMs <= startMs) return 0;
  if (ageMs >= fullMs) return 1;
  return (ageMs - startMs) / (fullMs - startMs);
}

/**
 * Bus priority, highest first.
 *
 * The level half of the law. Every rung below the loudest one is attenuated
 * while something above it is sounding, which is what makes the order audible
 * rather than merely documented.
 *
 * Speech sits under contacts and over the player's own noise (§13):
 * information outranks a voice, and a voice outranks atmosphere. A line is
 * never news about the water — it is authored, and the log already has it —
 * so a contact arriving mid-sentence dips the speaker rather than the reverse.
 */
export const BUS_PRIORITY = [
  'self-exposure',
  'contact',
  'speech',
  'self',
  'world',
  'music',
] as const;

export type BusRung = (typeof BUS_PRIORITY)[number];

/**
 * How far each rung ducks while another is sounding, as a linear gain —
 * §13's table, transcribed.
 *
 * A table rather than step arithmetic, and the change was forced: when the
 * speech rung went in between contact and self, "one step down is 0.55,
 * further is 0.3" would have moved every dip below it — self under a contact
 * from one step to two, and so from a recoverable dip to a decisive one — for
 * no reason anybody argued for. So each pair is written down, the pairs that
 * predate speech keep the values they had, and speech gets its own rows.
 *
 * Two cells under `speech` are deliberately 1. The world is what a player listens
 * to for whatever has not been said yet, and a voice that talked for eight seconds
 * over it at −10 dB would shut it for as long; the self bus carries the exposure strike and the
 * ping, which are the top of this chain, and a bus-level duck to make room
 * for a voice would cut the loudest event in the game. A line sits *over*
 * the player's own noise and the water rather than pressing them down, and a
 * water too loud to be sat over stands back by itself (`waterBed.ts`, `giveWay`).
 *
 * The `world` row is claimed by the Sounder's call (§5) and by nothing else on that
 * bus. The call itself is under none of this: it goes in past the world's gain.
 */
const DUCK_TABLE: Readonly<Record<BusRung, Partial<Record<BusRung, number>>>> = {
  'self-exposure': { contact: 0.55, speech: 0.3, self: 0.3, world: 0.3, music: 0.3 },
  contact: { speech: 0.55, self: 0.55, world: 0.3, music: 0.3 },
  speech: { music: 0.5 },
  self: { world: 0.55, music: 0.3 },
  world: { music: 0.55 },
  music: {},
};

/**
 * How far `rung` ducks while `active` is sounding, as a linear gain.
 *
 * 1 means untouched. A rung never ducks itself or anything above it: the
 * exposure cue arriving must not quieten the contact that arrives with it,
 * because both are information and the player is owed both.
 */
export function duckFor(rung: BusRung, active: BusRung | null): number {
  if (active === null) return 1;
  return DUCK_TABLE[active][rung] ?? 1;
}

/**
 * The louder of two rungs, for a caller holding more than one claim on the
 * chain at once — the self mixer's cue and a line still being spoken.
 */
export function louderRung(a: BusRung | null, b: BusRung | null): BusRung | null {
  if (a === null) return b;
  if (b === null) return a;
  return BUS_PRIORITY.indexOf(a) <= BUS_PRIORITY.indexOf(b) ? a : b;
}
