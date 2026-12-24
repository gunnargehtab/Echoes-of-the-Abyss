#!/usr/bin/env node
/**
 * How long CI takes on `main`, against the target in lib/reading.mjs.
 *
 * The figure used to be a sentence, in `ci.yml` and in the `steward` skill, and
 * both went stale the same quiet way: they said a run took "about two minutes"
 * for as long as it took nearly eight. A number a script prints cannot.
 *
 * It reads `main`'s runs only. Every merge gets one and nothing cancels it, so
 * they are the whole population rather than the branches somebody finished.
 *
 *   NODE_USE_ENV_PROXY=1 node tools/ci-time/read.mjs [--runs=40] [--check]
 *
 * Needs GITHUB_TOKEN or GH_TOKEN. The jobs table is read off the newest ten runs,
 * at one request each. Exit 0 with a reading; `--check` exits 1 when the target is
 * missed; 2 when nothing could be read, since no reading is not a pass.
 */

import { report, timedRuns } from './lib/reading.mjs';

const API = 'https://api.github.com/repos/gunnargehtab/Echoes-of-the-Abyss/actions';
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
const args = process.argv.slice(2);
const wanted = Number(args.find((a) => a.startsWith('--runs='))?.slice(7) ?? 40);

function cannotRead(reason) {
  console.error(`ci-time: ${reason}`);
  process.exit(2);
}

if (!token) cannotRead('set GITHUB_TOKEN or GH_TOKEN.');
if (!Number.isInteger(wanted) || wanted < 1 || wanted > 100) {
  cannotRead('--runs takes a whole number from 1 to 100.');
}

async function get(path) {
  const response = await fetch(`${API}/${path}`, {
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${token}`,
      'user-agent': 'echoes-ci-time',
    },
  }).catch((error) => cannotRead(`${path}: ${error.cause?.message ?? error.message}`));
  if (!response.ok) cannotRead(`${path}: HTTP ${response.status}`);
  return response.json();
}

const { workflow_runs: listed } = await get(
  'workflows/ci.yml/runs?branch=main&event=push&status=success&per_page=100'
);
const runs = timedRuns(listed).slice(0, wanted);
const jobs = await Promise.all(
  runs.slice(0, 10).map(async ({ id }) => (await get(`runs/${id}/jobs?per_page=50`)).jobs)
);

const { ok, text } = report(runs, jobs.flat());
console.log(text);
if (runs.length === 0) process.exit(2);
if (args.includes('--check') && !ok) process.exit(1);
