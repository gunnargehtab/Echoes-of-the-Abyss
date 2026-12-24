---
name: upkeep
description: The weekly look at what drifts while nobody is looking, prose that disagrees with the code and CI's time against its target. Use when the weekly upkeep Routine fires, or when asked whether the docs still match the code.
---

# Weekly upkeep

Prose drifts quietly: nothing fails when a sentence stops being true. At least 20 of the
first 221 `finding` issues were a document or a comment that disagreed with the code, each
met by somebody reading it for another reason. This reads the documents
nobody has had a reason to open.

One pull request at most, and it changes prose only. GitHub access, and whose words count,
are [`work-issue`](../work-issue/SKILL.md)'s ("Who may steer this loop").

## 1. Pick five documents

First look for an open pull request from a `claude/upkeep-*` branch **of this repository**:
a fork can use the name. One exists: the owner has not taken it yet, so add nothing to it,
since `review-pr` reads a pull request once, and do §4 and §6 only. None:

```bash
git fetch origin main && git checkout -B claude/upkeep-<yyyy-mm-dd> origin/main
```

Then `node tools/claude-docs/drift.mjs --top=45` ranks the documents nobody has touched
while the code they name moved. It cannot see a busy one: an edit anywhere resets the whole
file, so `docs/ui-ux.md` scores nothing, and is left to the people who keep editing it.

Take the five highest that no run has read in eight weeks. Each run leaves a line starting
`Upkeep read:` on the open `routine-log` issue (§6). Print those lines alone, never the log:

```bash
gh api "repos/gunnargehtab/Echoes-of-the-Abyss/issues/<log>/comments?per_page=100&page=<p>&since=$(date -u -d '56 days ago' +%FT%TZ)" \
  --jq '"page of \(length)", (.[] | select(.user.login == "gunnargehtab") | .body | scan("Upkeep read:.*"))'
```

Go on to the next page while one holds 100. A log opened less than eight weeks ago names its
predecessor in its body: read that one the same way.

## 2. Check every claim in them

Read the whole document. For each sentence that says something checkable, check it at
`origin/main`: a count, a path, a command and what it prints, a time, a behaviour, and a
status word such as *built*, *not built*, *owed*, *planned*, *private*. Run the command
where one settles it. A document is done when every such sentence has been checked, not
when a wrong one turns up.

## 3. Sort what is false

- **It describes**: the tree, the tools, what is built. Fix the sentence. Replace a figure
  that will move again with the command that prints it.
- **It specifies**: a mechanic, a SPEC number, what a screen promises. The docs are
  canonical, so the code may be the bug. Unless an open issue already says it, file one
  `finding` citing both lines, with the options and a recommendation (`work-issue` §7), and
  leave the sentence.
- **It is a rule nobody follows any more**, or it bounds the loop (`work-issue` §5's list).
  File it the same way, and leave the sentence: a rule is not wrong because it was broken.
- **It is inside the balance freeze**: leave it, and say so in the record.

## 4. Read CI's time

```bash
NODE_USE_ENV_PROXY=1 node tools/ci-time/read.mjs --check
```

Past the target and no open issue says so: file one, labelled `finding` and `infra`, with
the table it printed, the slowest job, and what grew in it. Profile before naming a cause.
In December 2026 the slow part was one test file and one hot loop, and neither was what
the shards suggested.

## 5. The pull request

Run `npm run gates` whole, since some suites read these documents. Then open one pull
request in the template's shape, not a draft. It carries neither `routine` nor `automerge`,
so [`review-pr`](../review-pr/SKILL.md) reads it and the owner merges it. Subscribe to it
and drive it with [`steward`](../steward/SKILL.md).

Nothing false in any of them: open none.

## 6. Leave the record

End every run with one comment on the open `routine-log` issue, under 100 words, listing
only the documents you finished. A run that §1 cut short writes `Upkeep read: none` and the
open pull request's number.

> Upkeep read: `<path>`, `<path>`, …
> Sentences fixed, findings filed, and CI's 90th percentile.

Your reply repeats it.

## Related

`tools/claude-docs/drift.mjs` · `tools/ci-time/read.mjs` ·
[`work-issue`](../work-issue/SKILL.md) §4 (`finding`), §7 (options) ·
[`roadmap-sync`](../roadmap-sync/SKILL.md) (which keeps `docs/ROADMAP.md`, daily)
