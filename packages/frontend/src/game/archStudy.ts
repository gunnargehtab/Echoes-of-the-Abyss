/**
 * Whether the prologue draws Sorrowgate's arch — docs/sorrowgate-arch-study.md
 * §7 "Isolation"; docs/graphics-standards.md gate 1, "Public landmarks".
 *
 * On in every build since the owner shipped the study on 23 December 2026
 * (#2265): the public landmark, its licensed light and its licensed motion,
 * on the prologue's mission look alone. The campaign board's world wears that
 * look, so it stands a still copy wherever it draws Sorrowgate in detail.
 * Radicals on the same ground, every other mission and every skirmish draw no
 * landmark (`landmarksFor`).
 *
 * False only for a development build opened with `?arch-study=0`, which is
 * the off half of an on/off pair, as `?seabed-detail=0` is (seabedDetail.ts).
 * The study's drives open with `?arch-study=1`, from when it was off by
 * default; that still draws it, as no parameter does.
 */
import { PUBLIC_LANDMARKS, type PublicLandmark } from '@echoes/shared';
import type { WorldLook } from './tutorialLook.ts';

export function archStudyEnabled(dev: boolean, search: string): boolean {
  return !(dev && new URLSearchParams(search).get('arch-study') === '0');
}

/** The predicate is the only gate. */
export const ARCH_STUDY_ON = archStudyEnabled(
  import.meta.env?.DEV === true,
  typeof window === 'undefined' ? '' : window.location.search
);

/**
 * The public landmarks a look draws on a map: the shared table's on the
 * prologue's look, and none on any other (§7 "Isolation"). Radicals on the
 * same ground is the standard look, so it draws none. This names the
 * prologue's look, as Isolation requires, never a map: a layer draws any
 * map's list. What a layer stands (PerspectiveView.ts) and what a launch
 * waits for (worldTravel.ts `prepareRegion`) are one rule, so a travel never
 * joins ahead of a landmark its session will draw.
 */
export function landmarksFor(mapId: string | null, look: WorldLook): readonly PublicLandmark[] {
  if (!ARCH_STUDY_ON || look !== 'sorrowgate' || mapId === null) return [];
  return PUBLIC_LANDMARKS[mapId] ?? [];
}
