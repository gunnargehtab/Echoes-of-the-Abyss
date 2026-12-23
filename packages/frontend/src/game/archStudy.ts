/**
 * Whether the prologue draws Sorrowgate's arch — docs/sorrowgate-arch-study.md
 * §7 "Isolation"; docs/graphics-standards.md gate 1, "Public landmarks".
 *
 * On in every build since the owner shipped the study on 23 December 2026
 * (#2265): the public landmark, its licensed light and its licensed motion,
 * on the prologue's mission look alone. Radicals on the same ground, every
 * other mission and every skirmish draw no landmark, because the view asks
 * for a map's landmarks only under the 'sorrowgate' look (PerspectiveView.ts
 * `studyLandmarks`).
 *
 * False only for a development build opened with `?arch-study=0`, which is
 * the off half of an on/off pair, as `?seabed-detail=0` is (seabedDetail.ts).
 * The study's drives open with `?arch-study=1`, from when it was off by
 * default; that still draws it, as no parameter does.
 */
export function archStudyEnabled(dev: boolean, search: string): boolean {
  return !(dev && new URLSearchParams(search).get('arch-study') === '0');
}

/** The predicate is the only gate. */
export const ARCH_STUDY_ON = archStudyEnabled(
  import.meta.env?.DEV === true,
  typeof window === 'undefined' ? '' : window.location.search
);
