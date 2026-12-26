/** What a set of CI runs took, as the two figures the target is stated in. */

/**
 * The target, stated here and nowhere else: nine runs in ten on `main` finish
 * inside five minutes. The 90th percentile rather than the median, because the
 * slow run is the one somebody is waiting on, and a median hides it. Five minutes
 * is the example in the thread #2290 came from, and the owner's to move.
 */
export const TARGET = { percentile: 90, seconds: 300 };
const TAIL = `${TARGET.percentile}th percentile`;

/** Nearest-rank percentile of a list of numbers, or null for an empty one. */
export function percentile(values, p) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)];
}

const seconds = (from, to) => (Date.parse(to) - Date.parse(from)) / 1000;

/**
 * The runs worth timing, from the API's list of finished ones, in its order. A
 * failed or cancelled run stopped early, and a second attempt times the retry
 * rather than the pipeline.
 */
export function timeable(runs) {
  return runs.filter((run) => run.conclusion === 'success' && run.run_attempt === 1);
}

/**
 * How long a run took, from its first job's start to its last job's end.
 *
 * Not from the run's own `run_started_at`, which is when the merge landed. Until
 * #2298 `main`'s runs shared a concurrency group, so one could wait minutes behind
 * another before any job began, and that wait says how close together two merges
 * landed and nothing about the pipeline. Nor from the end of the run before it:
 * runs overlap now, and that would cut off work this one had already done.
 */
export function runSeconds(jobs) {
  const ran = jobs.filter((job) => job.conclusion !== 'skipped');
  const starts = ran.map((job) => Date.parse(job.started_at));
  const ends = ran.map((job) => Date.parse(job.completed_at));
  return (Math.max(...ends) - Math.min(...starts)) / 1000;
}

/** Seconds per job name, across the jobs of several runs. */
export function jobTimes(jobs) {
  const times = new Map();
  for (const job of jobs) {
    if (job.conclusion !== 'success') continue;
    if (!times.has(job.name)) times.set(job.name, []);
    times.get(job.name).push(seconds(job.started_at, job.completed_at));
  }
  return times;
}

const round = (value) => `${Math.round(value)} s`;

/**
 * The report on some runs, each given as the list of its jobs, newest first, and
 * whether they meet the target. No runs is not a pass. The jobs table reads the
 * newest ten.
 */
export function report(runs) {
  const wall = runs.map(runSeconds);
  const newest = runs.slice(0, 10);
  if (wall.length === 0) return { ok: false, text: 'No green runs to read.' };
  const tail = percentile(wall, TARGET.percentile);
  const ok = tail <= TARGET.seconds;
  const rows = [...jobTimes(newest.flat())]
    .map(([name, times]) => ({
      name,
      mid: percentile(times, 50),
      tail: percentile(times, TARGET.percentile),
    }))
    .sort((a, b) => b.mid - a.mid)
    .map(({ name, mid, tail: slow }) => `  ${name.padEnd(18)} ${round(mid).padStart(7)} ${round(slow).padStart(7)}`);
  return {
    ok,
    text: [
      `CI on main, ${wall.length} green runs: median ${round(percentile(wall, 50))}, ` +
        `${TAIL} ${round(tail)}, slowest ${round(Math.max(...wall))}.`,
      `Target: ${TAIL} within ${round(TARGET.seconds)}. ${ok ? 'Met.' : 'Missed.'}`,
      ...(rows.length > 0
        ? [
            '',
            `By job, over the newest ${newest.length}:`,
            `  ${'job'.padEnd(18)} ${'median'.padStart(7)} ${`${TARGET.percentile}th`.padStart(7)}`,
            ...rows,
          ]
        : []),
    ].join('\n'),
  };
}
