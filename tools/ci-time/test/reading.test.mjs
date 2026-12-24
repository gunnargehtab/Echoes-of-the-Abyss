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

// A run from `from` to `to`, on a clock the runs share.
const span = (id, from, to, extra = {}) =>
  run(id, 0, { run_started_at: at(from), updated_at: at(to), ...extra });

test('only a green first attempt is timed', () => {
  const runs = timedRuns([
    span(1, 0, 200),
    span(2, 1000, 1020, { conclusion: 'cancelled' }),
    span(3, 2000, 2090, { conclusion: 'failure' }),
    span(4, 3000, 3060, { run_attempt: 2 }),
    span(5, 4000, 4010, { conclusion: null }),
  ]);
  assert.deepEqual(runs, [{ id: 1, seconds: 200 }]);
});

test('a run that waited behind another is timed from when it could start', () => {
  const runs = timedRuns([
    span(3, 250, 900), // landed while 2 was waiting or running
    span(2, 100, 600), // landed 100 s into 1, which ran to 300
    span(1, 0, 300),
  ]);
  assert.deepEqual(runs, [
    { id: 3, seconds: 300 },
    { id: 2, seconds: 300 },
    { id: 1, seconds: 300 },
  ]);
});

test('a run waits behind a failed one too, and not behind a cancelled one', () => {
  assert.deepEqual(
    timedRuns([span(1, 0, 300, { conclusion: 'failure' }), span(2, 100, 600)]),
    [{ id: 2, seconds: 300 }]
  );
  assert.deepEqual(
    timedRuns([span(1, 0, 300, { conclusion: 'cancelled' }), span(2, 100, 600)]),
    [{ id: 2, seconds: 500 }]
  );
  // GitHub moved the first run's end, months on, past everything that followed it.
  assert.deepEqual(
    timedRuns([span(1, 0, 90000, { conclusion: 'failure' }), span(2, 100, 600)]),
    [{ id: 2, seconds: 500 }]
  );
});

test('the target is judged on the tail: a good median does not excuse it', () => {
  const taking = (...times) => times.map((seconds, id) => ({ id, seconds }));
  const quick = Array.from({ length: 8 }, () => 100);
  const over = TARGET.seconds + 1;
  const missed = report(taking(...quick, over, over), []);
  assert.equal(missed.ok, false);
  assert.ok(missed.text.includes(`median 100 s, ${TARGET.percentile}th percentile ${over} s`));
  assert.match(missed.text, /Missed\./);
  const met = report(taking(...quick, TARGET.seconds, 3 * TARGET.seconds), []);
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
