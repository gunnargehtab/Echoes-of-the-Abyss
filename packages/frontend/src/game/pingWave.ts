/**
 * The ping's wavefront: the noise of the player's own ping going out
 * (docs/style-neon-noir.md, "Motion and FX timing"; docs/ui-ux.md §6, #2237).
 *
 * The ring is the *cost*, not the reveal. It runs to the 2,400 m the preview's outer
 * ring promised, over the sweep's own second and a half, and what the ping found comes
 * back on its echoes' clock. Those are two clocks and two radii, so the ring passes a
 * contact before its echo lands and marks no return.
 *
 * It says nothing the player was not told: their own hull's ping, from where that hull
 * stood. An enemy's has no ring here, since its centre is what the server withholds.
 */

import { ACTIVE_SONAR } from '@echoes/shared';
import { PING_TRANSMIT_S } from '../audio/selfVoice.ts';

/** How long the front takes to arrive: as long as the ear hears it leave. */
export const PING_WAVE_MS = PING_TRANSMIT_S * 1000;

/** How long the hull is loud, and so how long the ring has to be gone by. */
const EMISSION_MS = ACTIVE_SONAR.REVEAL_DURATION_S * 1000;

/**
 * The front's core. Pure white, which style-neon-noir's Don'ts keep for a core that
 * stays nowhere: the front crosses 1.6 m of water a millisecond, and the ring that
 * stays behind at 2,400 m has none.
 */
export const PING_CORE = 0xffffff;

/**
 * Stroke widths, screen pixels before the UI scale. TUNABLE. Red under white, with the
 * glow recipe's one halo under both (docs/style-neon-noir.md).
 */
export const PING_WAVE_PX = { HALO: 11, RING: 4, CORE: 1.5 } as const;

/** The halo's share of the ring's alpha: the glow recipe's 35 %. */
export const PING_HALO_SHARE = 0.35;

export interface PingWave {
  radiusM: number;
  /** Whether it is still going out, and wears the white core. */
  front: boolean;
  /** What is left of its peak alpha, 0-1. */
  strength: number;
}

/**
 * The ring `ageMs` after the ping, or null once its three seconds are up. It asks nothing
 * of the hull: one sunk in that time has already made the noise.
 */
export function pingWaveAt(ageMs: number): PingWave | null {
  if (ageMs < 0 || ageMs >= EMISSION_MS) return null;
  if (ageMs < PING_WAVE_MS) {
    const radiusM = ACTIVE_SONAR.SELF_REVEAL_RADIUS_M * (ageMs / PING_WAVE_MS);
    return { radiusM, front: true, strength: 1 };
  }
  return {
    radiusM: ACTIVE_SONAR.SELF_REVEAL_RADIUS_M,
    front: false,
    strength: 1 - (ageMs - PING_WAVE_MS) / (EMISSION_MS - PING_WAVE_MS),
  };
}
