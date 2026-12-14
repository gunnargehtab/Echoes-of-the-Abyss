/**
 * Frame-cost telemetry for the gate-6 measurement drive.
 *
 * The drive that gate 6 specifies ([docs/graphics-standards.md]) reads avg and
 * worst frame cost *at each of five stations*, which is a different statistic
 * from "since the page loaded" in two ways that used to be silent:
 *
 * - **A worst case must belong to a station.** A maximum that is only ever
 *   raised reports, at station five, whatever the load hitch before station one
 *   cost. `reset()` is the station boundary, and it is the whole reason this is
 *   a class rather than two fields.
 * - **An average must say how many frames it averaged.** A fixed window is
 *   honest only while the observer holds still for a windowful — 4 s at 60 fps,
 *   and considerably longer on a slow machine, which is exactly where the
 *   window is widest and the temptation to move on is greatest. `frames`
 *   (window) and `count` (station) are both reported so a blended average is
 *   visible rather than inferred.
 *
 * The window is a ring rather than a shifted array because this is an
 * instrument: an O(n) memmove per frame at 60 Hz is cost the measurement would
 * then be measuring.
 */

/** Frames in the rolling average — four seconds at 60 fps. */
const WINDOW = 240;

export class FrameCost {
  private readonly samples = new Float64Array(WINDOW);
  /** Where the next sample lands; the ring wraps and overwrites. */
  private cursor = 0;
  /** Samples held in the ring, saturating at WINDOW. */
  private held = 0;
  /** Samples taken since the last reset, unbounded — the station's frame count. */
  private taken = 0;
  private sum = 0;
  private peak = 0;

  add(ms: number): void {
    if (this.held === WINDOW) this.sum -= this.samples[this.cursor]!;
    else this.held++;
    this.samples[this.cursor] = ms;
    this.cursor = (this.cursor + 1) % WINDOW;
    this.sum += ms;
    this.taken++;
    if (ms > this.peak) this.peak = ms;
  }

  /** Begin a new station: the worst case and the average start over here. */
  reset(): void {
    this.cursor = 0;
    this.held = 0;
    this.taken = 0;
    this.sum = 0;
    this.peak = 0;
  }

  /** Mean over the rolling window, 0 before the first sample. */
  get avg(): number {
    return this.held === 0 ? 0 : this.sum / this.held;
  }

  /** Worst frame of this station — never of a previous one. */
  get worst(): number {
    return this.peak;
  }

  /** Frames the average covers. Below `count`, the average blends nothing. */
  get frames(): number {
    return this.held;
  }

  /** Frames since the station began, which the average may not all cover. */
  get count(): number {
    return this.taken;
  }
}

/** Two decimals is the resolution a frame budget is argued at. */
export function ms(value: number): number {
  return Number(value.toFixed(2));
}

/** What a frame added to the renderer: three's own counts since the last frame ended. */
export interface FrameAdds {
  readonly programs: number;
  readonly textures: number;
  readonly geometries: number;
}

/** The station's worst frame, split: milliseconds a section, and what it added. */
export interface WorstFrame {
  readonly ms: number;
  readonly parts: Readonly<Record<string, number>>;
  readonly added: FrameAdds;
}

/**
 * The station's worst conn frame, split by the sections the frame names.
 *
 * `FrameCost.worst` says how long the worst frame took and nothing of why.
 * The stalls after a camera jump on the named GPU (#2087, #2150) read 50 to
 * 650 ms there and do not reproduce on a software rasteriser, so the run that
 * sees one has to bring back where the time went: a section that holds it
 * names the work, a program added since the last frame names a link (one
 * `precompile` began between frames included), and time spread over every
 * section names something outside them, a collection or a wait.
 * Like `FrameCost`, it never reads a clock: the caller hands it each time.
 */
export class FrameParts {
  private readonly frame = new Map<string, number>();
  private startedAt = 0;
  private lastAt = 0;
  private worstFrame: WorstFrame | null = null;

  /** The frame starts at `t`. */
  begin(t: number): void {
    this.frame.clear();
    this.startedAt = t;
    this.lastAt = t;
  }

  /** The section `name` ends at `t`: the time since the last mark is its. A
   * name marked twice in a frame sums. */
  mark(name: string, t: number): void {
    this.frame.set(name, (this.frame.get(name) ?? 0) + (t - this.lastAt));
    this.lastAt = t;
  }

  /** The frame ends at `t`, its last section named `name`; kept if the station's worst. */
  end(name: string, t: number, added: FrameAdds): void {
    this.mark(name, t);
    const total = t - this.startedAt;
    if (this.worstFrame !== null && total <= this.worstFrame.ms) return;
    const parts: Record<string, number> = {};
    for (const [section, spent] of this.frame) parts[section] = ms(spent);
    this.worstFrame = { ms: ms(total), parts, added };
  }

  /** A station boundary, as `FrameCost.reset`. */
  reset(): void {
    this.worstFrame = null;
  }

  /** This station's worst frame, or null before its first. */
  get worst(): WorstFrame | null {
    return this.worstFrame;
  }
}
