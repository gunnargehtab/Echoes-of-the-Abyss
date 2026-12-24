#!/usr/bin/env node
/**
 * The documents nobody has touched while their code moved, most first, for `/upkeep`.
 * lib/drift.mjs says how they are ranked and what the order does not prove.
 *
 *   node tools/claude-docs/drift.mjs [--top=15]
 *
 * It ranks every tracked markdown file but the records: screenshots, concept art,
 * committed baselines and the skill experiments say what was true on a day, and the
 * vendored skills are upstream's. It needs the whole history, so a shallow clone is
 * refused rather than ranked wrong.
 */

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseHistory, rank } from './lib/drift.mjs';

const top = process.argv.find((a) => a.startsWith('--top='))?.slice(6) ?? '15';
if (!/^[1-9]\d*$/.test(top)) {
  process.stderr.write(`--top takes a whole number from 1 up, not "${top}".\n`);
  process.exit(2);
}

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const git = (...args) => {
  const { status, stdout, stderr } = spawnSync('git', args, {
    cwd: repo,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  if (status !== 0) {
    process.stderr.write(stderr ?? '');
    process.exit(2);
  }
  return stdout;
};

if (git('rev-parse', '--is-shallow-repository').trim() === 'true') {
  process.stderr.write(
    'A shallow clone holds too little history to rank: git fetch --unshallow.\n'
  );
  process.exit(2);
}

const vendored = [
  ...readFileSync(resolve(repo, '.claude/VENDORED-SKILLS.md'), 'utf8')
    .split('## What is here')[1]
    .split(/\n## /)[0]
    .matchAll(/^\|\s*`([^`]+)`/gm),
].map(([, name]) => `.claude/skills/${name}/`);
const RECORDS = [
  'docs/screenshots/',
  'docs/concept-art/',
  'tools/balance/baselines/',
  '.claude/skill-eval/',
  ...vendored,
];

const tracked = git('ls-files', '-z').split('\0').filter(Boolean);
const documents = tracked
  .filter((file) => file.endsWith('.md') && !RECORDS.some((prefix) => file.startsWith(prefix)))
  .map((file) => ({ file, text: readFileSync(resolve(repo, file), 'utf8') }));
const history = parseHistory(git('log', '--no-merges', '--format=@%ct', '--name-only'));

const ranked = rank(documents, tracked, history);
console.log(`${ranked.length} of ${documents.length} documents name code that has moved since.\n`);
for (const { file, last, score, moved } of ranked.slice(0, Number(top))) {
  const day = new Date(last * 1000).toISOString().slice(0, 10);
  const worst = moved
    .slice(0, 3)
    .map(({ path, share }) => `${path.split('/').pop()} ${Math.round(share * 100)}%`);
  console.log(`${score.toFixed(1).padStart(5)}  ${day}  ${file}  (${worst.join(', ')})`);
}
