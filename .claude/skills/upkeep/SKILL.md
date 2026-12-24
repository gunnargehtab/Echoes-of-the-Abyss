---
name: upkeep
description: The weekly look at what drifts while nobody is looking, prose the code contradicts and CI's time against its target. Use when the weekly upkeep Routine fires, or when asked whether the docs still match the code.
---

# Weekly upkeep

Prose drifts quietly: nothing fails when a sentence stops being true. Of the 221 `finding`
issues filed by 24 December 2026, at least 20 were a doc or a comment the code had left
behind, each found by somebody reading it for another reason. This reads them on purpose.

One pull request at most, and it changes prose only. GitHub access, and whose words count,
are [`work-issue`](../work-issue/SKILL.md)'s.

## 1. Pick five documents

```bash
git fetch origin main && git checkout -B claude/upkeep-<yyyy-mm-dd> origin/main
node tools/claude-docs/drift.mjs
git log --first-parent --since=8.weeks --format=%b --grep='^Upkeep read:' origin/main
```

The first command ranks each document by how much of the code it names has changed since
the document last did. The second names the ones recent runs read. Take the five highest
that no run has read in eight weeks. An open `claude/upkeep-*` pull request is this week's:
add to it instead.

## 2. Check every claim in them

Read the whole document. For each sentence that says something checkable, check it at
`origin/main`: a count, a path, a command and what it prints, a time, a behaviour, and a
status word such as *built*, *not built*, *owed*, *planned*, *private*. Run the command
where one settles it. A document is done when every such sentence has been checked, not
when a wrong one turns up.

## 3. Sort what is false

- **It describes**: the tree, the tools, the process, what is built. Fix the sentence.
  Replace a figure that will move again with the command that prints it.
- **It specifies**: a mechanic, a SPEC number, what a screen promises. The docs are
  canonical, so the code may be the bug. File one `finding` citing both lines, with the
  options and a recommendation (`work-issue` §7), and leave the sentence.
- **It bounds the loop** (`work-issue` §5's list): an issue, and stop.
- **It is inside the balance freeze**: leave it, and say so in the reply.

## 4. Read CI's time

```bash
NODE_USE_ENV_PROXY=1 node tools/ci-time/read.mjs --check
```

Past the target and no open issue says so: file one, labelled `finding` and `infra`, with
the table it printed, the slowest job, and what grew in it. Profile before naming a cause.
In December 2026 the slow part was one test file and one hot loop, and neither was what
the shards suggested.

## 5. The pull request

`npm run gates -- --only=docs:lint,docs:links,docs:claude,check:invariants`, then one pull
request in the template's shape, not a draft. It carries neither `routine` nor
`automerge`, so [`review-pr`](../review-pr/SKILL.md) reads it and the owner merges it. Its
Solution ends with the line the next run looks for:

> Upkeep read: `<path>`, `<path>`, …

Nothing false in any of the five: open none. Say which you read in the reply.

## 6. End with one line

The documents read, the sentences fixed, the findings filed, and CI's 90th percentile.

## Related

`tools/claude-docs/drift.mjs` · `tools/ci-time/read.mjs` ·
[`work-issue`](../work-issue/SKILL.md) §4 (`finding`), §7 (options) ·
[`roadmap-sync`](../roadmap-sync/SKILL.md) (which keeps `docs/ROADMAP.md`, daily)
