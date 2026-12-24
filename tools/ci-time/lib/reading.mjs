/** What a set of CI runs took, as the two figures the target is stated in. */

/**
 * The target, stated here and nowhere else: nine runs in ten on `main` finish
 * inside five minutes. The 90th percentile rather than the median, because the
 * slow run is the one somebody is waiting on, and a median hides it.
 */
export const TARGET = { percentile: 90, seconds: 300 };

/** Nearest-rank percentile of a list of numbers, or null for an empty one. */
export function percentile(values, p) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)];
}

const seconds = (from, to) => (Date.parse(to) - Date.parse(from)) / 1000;

/**
 * The runs worth timing, from the API's list. A failed or cancelled run stopped
 * early, and a second attempt times the retry rather than the pipeline.
 */
export function timedRuns(runs) {
  return runs
    .filter((run) => run.conclusion === 'success' && run.run_attempt === 1)
    .map((run) => ({ id: run.id, seconds: seconds(run.run_started_at, run.updated_at) }));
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

/** The report, and whether the runs meet the target. No runs is not a pass. */
export function report(runs, jobs) {
  const wall = runs.map((run) => run.seconds);
  if (wall.length === 0) return { ok: false, text: 'No green runs to read.' };
  const tail = percentile(wall, TARGET.percentile);
  const ok = tail <= TARGET.seconds;
  const rows = [...jobTimes(jobs)]
    .map(([name, times]) => ({ name, mid: percentile(times, 50), tail: percentile(times, 90) }))
    .sort((a, b) => b.mid - a.mid)
    .map(({ name, mid, tail: slow }) => `  ${name.padEnd(18)} ${round(mid).padStart(7)} ${round(slow).padStart(7)}`);
  return {
    ok,
    text: [
      `CI on main, ${wall.length} green runs: median ${round(percentile(wall, 50))}, ` +
        `90th percentile ${round(tail)}, slowest ${round(Math.max(...wall))}.`,
      `Target: 90th percentile within ${round(TARGET.seconds)}. ${ok ? 'Met.' : 'Missed.'}`,
      ...(rows.length > 0 ? ['', `  ${'job'.padEnd(18)} ${'median'.padStart(7)} ${'90th'.padStart(7)}`, ...rows] : []),
    ].join('\n'),
  };
}
