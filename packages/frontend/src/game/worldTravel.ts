/**
 * The board's frame and a launch's travel — docs/world-map.md §7.6 (#1462).
 *
 * The campaign board holds one camera frame over the mid-Rift, and launching
 * the prologue from it moves that camera home — onto the spawn, at the dolly a
 * commander's first sight of their force opens at — before any room is joined.
 * A travelled entry keeps that frame through the join (`holdOpeningFrame`), so
 * the session begins where the travel ended. Each frame is in its region's
 * own metres, and `inView` restates one in the metres the view stands in,
 * which are its latest session's region's (`PerspectiveView.rehome`, #1598).
 *
 * And what the world itself must fetch for the region before the join: §7.6's
 * "public ground and assets" (`prepareRegion`).
 */

import { RIFT_PLACES, WORLD, type PlanPoint, type WorldRegion } from '@echoes/shared';
import { HOME_DOLLY_M, HOME_PITCH_DEG, type CameraFrame } from './PerspectiveView.ts';
import { landmarksFor } from './archStudy.ts';
import { landmarkSpec, mapProps, propSpec } from './environment.ts';
import { whenEnvTemplatesReady } from './environmentModels.ts';
import { whenLandmarkTemplatesReady } from './landmarkModels.ts';
import { overviewSkin } from './worldOverview.ts';
import type { WorldLook } from './tutorialLook.ts';

/**
 * §7.6 step 1: north, the home pitch, `WORLD.BOARD_DOLLY_M` back from the
 * middle of the region's map, so the drowned city is mid-frame.
 */
export function boardFrame(region: WorldRegion): CameraFrame {
  return {
    xM: region.widthM / 2,
    yM: region.heightM / 2,
    distanceM: WORLD.BOARD_DOLLY_M,
    yawDeg: 0,
    pitchDeg: HOME_PITCH_DEG,
  };
}

/**
 * Each placed region's spawn, as §7.2's anchor table names it: Sorrowgate's
 * court, the flight's spawn at the arch; the muster, the intake's; the shelf
 * lane, the survey's; the rendering row, the yard's; Face Two's muster, the
 * shift's; Face Six's rail head, the column's; the Fourth's mouth, the
 * picket's; the Holdfast, the tide's, for both of Marr's missions; Kell Face,
 * the column's, for both of the Kell Shoulder's; the Furrow's Foot, the
 * day's, for both of the Furrow's; the Staging, where the Rim's spawn stands on
 * §7.2's own anchor, for all five of the Rim's; the Board's rail, the
 * session's; the Works Yard, the writ's; the Undermarshalcy, the calling's;
 * the stalls, the shift's; and the Third's Approach, the foot of the First and
 * the Rest's Head, each the party's.
 */
const SPAWN_PLACE: Readonly<Record<string, string>> = {
  sorrowgate: 'sorrowgate',
  'banding-ground': 'the-muster',
  'first-trench-margin': 'the-shelf-lane',
  'shallow-band': 'the-row',
  'ninefold-workings': 'face-two',
  'ninefold-face-six': 'face-six-rail-head',
  'fourth-foot': 'fourths-mouth',
  'marr-plateau': 'the-holdfast',
  'kell-shoulder': 'kell-face',
  'anholt-furrow': 'furrows-foot',
  'mouth-rim': 'the-staging',
  'holding-board': 'the-boards-rail',
  'holding-underworks': 'the-works-yard',
  'upper-terraces': 'the-undermarshalcy',
  'attending-galleries': 'the-stalls',
  'outer-formations': 'the-thirds-approach',
  'the-first': 'the-firsts-foot',
  'the-rest': 'the-rests-head',
};

/**
 * §7.6 step 2's destination: home, which is the spawn — §7.2's anchor for the
 * region, public as the whole table is — north, at the home pitch and dolly.
 * Or where this mission's own force musters, on a map whose spawn is another's
 * (`MissionHeader.musterAt`, #2605). Undefined for a region the anchor table
 * does not place.
 */
export function arrivalFrame(region: WorldRegion, musterAt?: PlanPoint): CameraFrame | undefined {
  const id = SPAWN_PLACE[region.id];
  const spawn = id === undefined ? undefined : RIFT_PLACES.find((place) => place.id === id);
  if (spawn === undefined) return undefined;
  return {
    xM: musterAt?.x ?? spawn.x - region.x,
    yM: musterAt?.y ?? spawn.y - region.y,
    distanceM: HOME_DOLLY_M,
    yawDeg: 0,
    pitchDeg: HOME_PITCH_DEG,
  };
}

/**
 * A frame in `from`'s metres restated in `view`'s: the same place in the
 * atlas, since a region's metres are the atlas's less its origin (§7.2).
 */
export function inView(frame: CameraFrame, from: PlanPoint, view: PlanPoint): CameraFrame {
  return { ...frame, xM: frame.xM + from.x - view.x, yM: frame.yM + from.y - view.y };
}

/**
 * What the world fetches for a region before its room is joined (§7.6 step
 * 2, "the region's public ground and assets"): the overview's skin, and the
 * models of every prop the region's baseline ground stands, its public
 * landmark's among them, in the mission's look: the chart's copies, which the
 * travel ends on, and the lit ones the session stands. Public, all of it — the
 * map's ground is the atlas's — and settled either way: a piece that fails is
 * done, so a launch is never held on it.
 */
export function prepareRegion(region: WorldRegion, look: WorldLook): Promise<void> {
  const landmarks = landmarksFor(region.mapId, look);
  const placed = mapProps(region.mapId, look, landmarks);
  const slugs = [...new Set(placed.map((placement) => placement.slug))];
  const props = slugs.flatMap((slug) => propSpec(slug) ?? []);
  const specs = landmarks.flatMap((landmark) => landmarkSpec(landmark.slug) ?? []);
  return Promise.allSettled([
    overviewSkin(),
    whenEnvTemplatesReady(props, look),
    whenLandmarkTemplatesReady(specs, look),
  ]).then(() => undefined);
}

/** The cubic ease both ends of a travel settle on, 3t² − 2t³. */
const ease = (t: number): number => t * t * (3 - 2 * t);

/**
 * The frame `t` of the way from `from` to `to`, `t` in 0–1 and eased. The
 * dolly is interpolated in its logarithm, so a fivefold dolly-in reads as an
 * even approach rather than a rush at the start; the yaw takes the shorter
 * way round.
 */
export function travelFrame(from: CameraFrame, to: CameraFrame, t: number): CameraFrame {
  const k = ease(Math.min(1, Math.max(0, t)));
  const lerp = (a: number, b: number) => a + (b - a) * k;
  const turn = ((((to.yawDeg - from.yawDeg) % 360) + 540) % 360) - 180;
  return {
    xM: lerp(from.xM, to.xM),
    yM: lerp(from.yM, to.yM),
    distanceM: Math.exp(lerp(Math.log(from.distanceM), Math.log(to.distanceM))),
    yawDeg: from.yawDeg + turn * k,
    pitchDeg: lerp(from.pitchDeg, to.pitchDeg),
  };
}

/** What a travel moves: the view's camera, read and set whole. */
export interface FramedCamera {
  readonly frame: CameraFrame;
  setFrame(frame: CameraFrame): void;
}

/**
 * One travel, stepped by the caller's clock: from wherever the camera stands
 * to `to` over `durationS`. A duration of 0 — reduced motion — is a cut, and
 * `skip` cuts at any point (§7.6, "skippable at any point").
 */
export class Travel {
  private readonly from: CameraFrame;
  private startedAt: number | null = null;
  private finished = false;

  constructor(
    private readonly camera: FramedCamera,
    private readonly to: CameraFrame,
    private readonly durationS: number
  ) {
    this.from = camera.frame;
  }

  get done(): boolean {
    return this.finished;
  }

  /** Advance to `nowMs`; true once the camera stands on the destination. */
  step(nowMs: number): boolean {
    if (this.finished) return true;
    this.startedAt ??= nowMs;
    const t = this.durationS <= 0 ? 1 : (nowMs - this.startedAt) / (this.durationS * 1000);
    this.camera.setFrame(t >= 1 ? this.to : travelFrame(this.from, this.to, t));
    this.finished = t >= 1;
    return this.finished;
  }

  /** Cut to the destination now. */
  skip(): void {
    if (this.finished) return;
    this.camera.setFrame(this.to);
    this.finished = true;
  }
}
