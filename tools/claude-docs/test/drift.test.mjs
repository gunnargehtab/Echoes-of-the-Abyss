import assert from 'node:assert/strict';
import { test } from 'node:test';

import { namedFiles, parseHistory, rank } from '../lib/drift.mjs';

const TRACKED = ['src/match.ts', 'src/hub.ts', 'a/index.ts', 'b/index.ts', 'docs/other.md'];

test('a document names a file by its path, or by a name only one file has', () => {
  const text =
    'See `src/match.ts`, `hub.ts`, `index.ts`, `docs/other.md` and `gone/hub.ts`; match.ts.';
  assert.deepEqual([...namedFiles(text, TRACKED)].sort(), ['src/hub.ts', 'src/match.ts']);
});

test('the end of a path names a file when only one has it, and a line number is no part of it', () => {
  const tracked = [
    'packages/a/src/ai/commander.ts',
    'packages/b/src/ai/doctrine.ts',
    'c/ai/doctrine.ts',
  ];
  const named = (text) => [...namedFiles(text, tracked)];
  assert.deepEqual(named('`ai/commander.ts`'), ['packages/a/src/ai/commander.ts']);
  assert.deepEqual(named('`commander.ts:12`'), ['packages/a/src/ai/commander.ts']);
  assert.deepEqual(named('`src/ai/commander.ts:12-40`'), ['packages/a/src/ai/commander.ts']);
  assert.deepEqual(named('`ai/doctrine.ts` and `mmander.ts`'), []);
});

test('the score is the share of a file that came after the document, not its commits', () => {
  const history = new Map([
    ['docs/new-code.md', [100]],
    ['docs/hub-only.md', [100]],
    ['src/match.ts', [90, 110, 120, 130]], // three of four since
    ['src/hub.ts', [...Array(90).keys(), 101, 102, 103, 104, 105]], // five of ninety-five
  ]);
  const ranked = rank(
    [
      { file: 'docs/hub-only.md', text: '`src/hub.ts`' },
      { file: 'docs/new-code.md', text: '`src/match.ts`' },
    ],
    TRACKED,
    history
  );
  assert.deepEqual(
    ranked.map(({ file }) => file),
    ['docs/new-code.md', 'docs/hub-only.md']
  );
  assert.equal(ranked[0].score, 0.75);
});

test('a document its code has not outrun is not on the list', () => {
  const history = new Map([
    ['docs/fresh.md', [50, 200]],
    ['src/match.ts', [90, 199]],
  ]);
  assert.deepEqual(rank([{ file: 'docs/fresh.md', text: '`match.ts`' }], TRACKED, history), []);
});

test('the log is read as the times each path changed', () => {
  assert.deepEqual(
    [...parseHistory('@20\n\nsrc/a.ts\nsrc/b.ts\n@10\n\nsrc/a.ts\n')],
    [
      ['src/a.ts', [20, 10]],
      ['src/b.ts', [20]],
    ]
  );
});
