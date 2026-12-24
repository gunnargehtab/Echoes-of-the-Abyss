import assert from 'node:assert/strict';
import { test } from 'node:test';

import { TARGET, jobTimes, percentile, report, timedRuns } from '../lib/reading.mjs';

const at = (seconds) => new Date(Date.UTC(2026, 11, 24) + seconds * 1000).toISOString();
const run = (id, seconds, extra = {}) => ({
  id,
  conclusion: 'success',
  run_attempt: 1,
  run_started_at: at(0),
  updated_at: at(seconds),
  ...extra,
});

test('a percentile is a value that happened, by nearest rank', () => {
  const ten = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
  assert.equal(percentile(ten, 50), 5);
  assert.equal(percentile(ten, 90), 9);
  assert.equal(percentile([7], 90), 7);
  assert.equal(percentile([], 90), null);
});

test('only a green first attempt is timed', () => {
  const runs = timedRuns([
    run(1, 200),
    run(2, 20, { conclusion: 'cancelled' }),
    run(3, 90, { conclusion: 'failure' }),
    run(4, 60, { run_attempt: 2 }),
  ]);
  assert.deepEqual(runs, [{ id: 1, seconds: 200 }]);
});

test('the target is judged on the tail: a good median does not excuse it', () => {
  const quick = Array.from({ length: 8 }, (_, i) => run(i, 100));
  const slow = [run(8, TARGET.seconds + 1), run(9, TARGET.seconds + 1)];
  const missed = report(timedRuns([...quick, ...slow]), []);
  assert.equal(missed.ok, false);
  assert.match(missed.text, /median 100 s, 90th percentile 301 s.*\n.*Missed\./);
  const met = report(timedRuns([...quick, run(8, TARGET.seconds), run(9, 900)]), []);
  assert.equal(met.ok, true, 'exactly on the target is within it, and one outlier in ten is not the tail');
});

test('no runs is not a pass', () => {
  assert.equal(report([], []).ok, false);
});

test('jobs are listed slowest first, and a skipped one is left out', () => {
  const job = (name, seconds, conclusion = 'success') => ({
    name,
    conclusion,
    started_at: at(0),
    completed_at: at(seconds),
  });
  const jobs = [job('docs', 30), job('test (shard 1)', 90), job('docs', 50), job('build', 0, 'skipped')];
  assert.deepEqual([...jobTimes(jobs).keys()], ['docs', 'test (shard 1)']);
  const { text } = report(timedRuns([run(1, 100)]), jobs);
  assert.ok(text.indexOf('test (shard 1)') < text.indexOf('docs'), text);
});
