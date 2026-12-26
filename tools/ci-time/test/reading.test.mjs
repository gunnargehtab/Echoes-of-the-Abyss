import assert from 'node:assert/strict';
import { test } from 'node:test';

import { TARGET, jobTimes, percentile, report, runSeconds, timeable } from '../lib/reading.mjs';

const at = (seconds) => new Date(Date.UTC(2026, 11, 24) + seconds * 1000).toISOString();
const job = (name, from, to, conclusion = 'success') => ({
  name,
  conclusion,
  started_at: at(from),
  completed_at: at(to),
});

test('a percentile is a value that happened, by nearest rank', () => {
  const ten = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
  assert.equal(percentile(ten, 50), 5);
  assert.equal(percentile(ten, 90), 9);
  assert.equal(percentile([7], 90), 7);
  assert.equal(percentile([], 90), null);
});

test('only a green first attempt is timed', () => {
  const run = (id, conclusion, run_attempt = 1) => ({ id, conclusion, run_attempt });
  const runs = timeable([
    run(1, 'success'),
    run(2, 'cancelled'),
    run(3, 'failure'),
    run(4, 'success', 2),
    run(5, null),
    run(6, 'success'),
  ]);
  assert.deepEqual(
    runs.map(({ id }) => id),
    [1, 6]
  );
});

test('a run is timed from its first job to its last, whatever ran beside it', () => {
  assert.equal(
    runSeconds([job('checks', 210, 290), job('test', 200, 400), job('build', 400, 403)]),
    203
  );
  // A skipped job is stamped when it is skipped, which is not work.
  assert.equal(runSeconds([job('checks', 210, 290), job('docs', 0, 0, 'skipped')]), 80);
});

test('the target is judged on the tail: a good median does not excuse it', () => {
  const taking = (...times) => times.map((seconds) => [job('test', 0, seconds)]);
  const quick = Array.from({ length: 8 }, () => 100);
  const over = TARGET.seconds + 1;
  const missed = report(taking(...quick, over, over));
  assert.equal(missed.ok, false);
  assert.ok(missed.text.includes(`median 100 s, ${TARGET.percentile}th percentile ${over} s`));
  assert.match(missed.text, /Missed\./);
  const met = report(taking(...quick, TARGET.seconds, 3 * TARGET.seconds));
  assert.equal(met.ok, true, 'exactly on the target is within it, and one outlier in ten is not the tail');
});

test('no runs is not a pass', () => {
  assert.equal(report([]).ok, false);
});

test('jobs are listed slowest first, and a skipped one is left out', () => {
  const jobs = [
    job('docs', 0, 30),
    job('test (shard 1)', 0, 90),
    job('docs', 0, 50),
    job('build', 0, 0, 'skipped'),
  ];
  assert.deepEqual([...jobTimes(jobs).keys()], ['docs', 'test (shard 1)']);
  const { text } = report([jobs]);
  assert.ok(text.indexOf('test (shard 1)') < text.indexOf('docs'), text);
});

test('every run counts for the target, and the newest ten for the jobs table', () => {
  const { text } = report([
    ...Array.from({ length: 10 }, () => [job('docs', 0, 50)]),
    [job('retired', 0, 90)],
  ]);
  assert.match(text, /11 green runs: .*slowest 90 s/);
  assert.match(text, /over the newest 10:/);
  assert.ok(!text.includes('retired'), text);
});
