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
 * The runs worth timing, newest first, from the API's list of finished ones. A
 * failed or cancelled run stopped early, and a second attempt times the retry
 * rather than the pipeline.
 *
 * `main`'s runs share a concurrency group, so a merge that lands during a run
 * waits for it. That wait says how close together two merges landed and nothing
 * about the pipeline, so a run is timed from the end of the one before it when
 * that is later than its own start. Counted in, it put the 90th percentile at
 * 766 s where the runs themselves took 561. A wait behind the first attempt of a
 * run that was run again is still counted: GitHub keeps only the last attempt.
 */
export function timedRuns(runs) {
  const ran = runs
    .filter((run) => run.conclusion && run.conclusion !== 'cancelled')
    .sort((a, b) => Date.parse(a.run_started_at) - Date.parse(b.run_started_at));
  return ran
    .flatMap((run, i) => {
      if (run.conclusion !== 'success' || run.run_attempt !== 1) return [];
      const before = ran[i - 1]?.updated_at;
      // GitHub can move a run's `updated_at` about 100 days on, so an end past this
      // run's own is not one it waited for.
      const waited =
        before &&
        Date.parse(before) > Date.parse(run.run_started_at) &&
        Date.parse(before) < Date.parse(run.updated_at);
      return [{ id: run.id, seconds: seconds(waited ? before : run.run_started_at, run.updated_at) }];
    })
    .reverse();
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
 * The report, and whether the runs meet the target. No runs is not a pass. `jobs`
 * are those of the newest `jobRuns` of them.
 */
export function report(runs, jobs, jobRuns = runs.length) {
  const wall = runs.map((run) => run.seconds);
  if (wall.length === 0) return { ok: false, text: 'No green runs to read.' };
  const tail = percentile(wall, TARGET.percentile);
  const ok = tail <= TARGET.seconds;
  const rows = [...jobTimes(jobs)]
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
            `By job, over the newest ${jobRuns}:`,
            `  ${'job'.padEnd(18)} ${'median'.padStart(7)} ${`${TARGET.percentile}th`.padStart(7)}`,
            ...rows,
          ]
        : []),
    ].join('\n'),
  };
}
