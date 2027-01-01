# The agentic development loop

This records how the loop proposed in #709 was built here: which of its four
components already existed under another name, which one was genuinely missing,
and which were deliberately not built. It is the companion to
[`skills/dev-loop/SKILL.md`](skills/dev-loop/SKILL.md), which is the loop
itself, and to [`agents/loop-critic.md`](agents/loop-critic.md), which is the
half of it that cannot be a section of a file the author reads to itself.

It lives in `.claude/` rather than `docs/` for the same reason
`VENDORED-SKILLS.md` does: link checking on `docs/` is blocking in CI, and this
file's whole job is to point at skills, which live outside it.

## Where it comes from

Two sources, and they disagree about shape in a way worth writing down.

**#709** describes a Python tree — `/loop/loop.py`, `/loop/verifier.py`,
`/loop/harness/run_headless.py`, `/spec/`, `/tasks/open.json` — with four
components: a task system, a spec with invariants, a headless harness, and a
verifier. Its component breakdown is right. Its file layout was written against
a repository that is not this one: there is no Python here, the paths it names
(`src/systems/pressure_zone.ts`) do not exist, and the mechanic it names is not
built: `docs/hazards.md` §3 is "Abyssal Pressure Zones", and the same file's own
table rules it **site only** — "crush attrition already exists as a depth
mechanic; a *zone* would layer on top of it". So #709 asks for a harness
scenario against a hazard the docs deliberately left unbuilt.

**[dream-loop](https://github.com/achimala/dream-loop)** is the loop that
actually works, and it is an agent skill rather than a program: lock a target,
build toward it, hand the result to a **separate critic with fresh context**,
refine on its verdict, exit on a criterion. Its pro workflow is a seven-step
round with one judge subagent per round, a stall rule, and a stop-and-ask when
a redesign does not move the verdict.

The build follows dream-loop's shape and #709's component list.

An [opt-in upstream copy](../optional-skills/README.md) is also available for
isolated image-first visual prototypes. It lives outside the skill discovery
directories so its different target and exit criteria do not enter ordinary
sessions; it does not replace `dev-loop` for repository changes.

## What #709 asked for, and what it already was

| #709 component | Already here as | Built? |
| --- | --- | --- |
| Task system (`/tasks/open.json`) | GitHub Issues, plus `work-issue`'s selection rule, self-assignment and open-PR cap | No — a JSON task file would be a second backlog, diverging from the first by Thursday |
| Spec (`/spec/systems.md`) | `docs/` — the design bible, canonical, and the source of every SPEC constant | No — a second spec is the one thing `CLAUDE.md` is most emphatic against |
| Invariants (`/spec/invariants.md`) | Was scattered — stated as an invariant in prose in one place, and asserted across the suites | **Yes** — `docs/invariants.md`, 37 rows over 81 holders (`npm run check:invariants` at `2da92bc`), each naming its source and the test that holds it, with that gate failing when a holder is gone |
| Acceptance tests (`/spec/acceptance_tests.md`) | `tools/echo-sim/scenarios/*.json` with committed `.expected.json`, plus the three suites | No — the scenarios already are this, in a form a harness runs |
| Harness (`run_headless.py`) | `tools/echo-sim`, `tools/balance`, `tools/audio-meter`, `hull-intake`, and the `run-game` browser drive | No — five harnesses exist; what was missing was a rule for which to reach for, now the table in the `verify` skill |
| Verifier (`verifier.py`) | `npm run gates` — every blocking CI gate, one pass, one exit code | No — and a parallel verifier would drift from CI, which is the exact failure `tools/gates.mjs` was written to end |
| Per-cycle logs (`/logs/cycle_001.md`) | `work-issue` §8's per-firing comment on the run log (the open `routine-log` issue: #580, then #936), plus the claim and stopping comments on the worked issue — the log reaches whoever watches the loop, the issue comments whoever watches that issue | No — a per-cycle file per round would be a third record after the issue comment and the PR; `.dev-loop/` holds a round's scratch and is gitignored |
| Loop script (`loop.py`) | Nothing | **Yes** — `skills/dev-loop/SKILL.md` |
| Self-Refine | Nothing general; `hull-designer`/`hull-reviewer` is this pattern for hulls only | **Yes** — `agents/loop-critic.md` |

So the honest summary is that six of #709's eight pieces existed, and the two
that did not are the two that make it a *loop*: the round structure, and a
critic that is not the author.

## The three adaptations that matter

**The target is authored, not dreamed.** dream-loop's first step generates a
target image, because its user's prompt is the only specification in play. Here
`docs/` came first and code transcribes it, so generating a target would create
a second specification for the real one to disagree with. `dev-loop` instead
names, per kind of change, which doc section *is* the target. Visual work keeps
dream-loop's shape, because there a target image is right and the repository
already commits them under `docs/concept-art/`.

**The critic is pinned to the strongest model, not to a different one.**
`hull-reviewer` is deliberately pinned *away* from the authoring model, because
a blind spot about shape is aesthetic and travels with the model. A blind spot
about correctness is not that — it is what this session has already talked
itself into over three rounds — and fresh context is what cures it. So
`loop-critic` is `opus`, and the separation is carried by no editing tools, a
standing rule against writing through the `Bash` it needs for evidence, and no
resumed context.

**There is no score.** dream-loop exits at a rubric score of 8, which suits a
target that is an image. A correctness target is met or it is not, and a loop
that maximises a number will find numbers to maximise. `dev-loop`'s exit
criteria are all boolean, its stall rule counts *surviving findings* rather than
a delta, and `loop-critic` is told in as many words not to score balance —
because a refine loop grading a number's rightness is how tuning gets laundered
through a correctness review while `CLAUDE.md`'s balance freeze is in force.

## Guardrails, and where each is enforced

| #709 guardrail | Here |
| --- | --- |
| Max cycles per task | Five rounds, hard, in `dev-loop`, set by the owner on 21 November 2026 (#1782) — reaching it is a stall, and the pull request stays open with what is left written in its body. Only a **blocking** finding buys a round; a **minor** one is fixed and checked by the verification pass |
| Max patch size | Not a line count: one increment per round, and a round whose diff outgrows its target is a finding `loop-critic` raises |
| Schema validation for patches | `npm run gates` — type-check, lint, format, the model round-trip, all three doc gates |
| Crash detection | The suites, and the evidence step: a harness run that does not reproduce is `evidence-missing` |
| Progress detection | The `CARRIED OVER` section of the verdict, read by the stall rule |
| Rollback on catastrophic failure | Instalment pushes on a branch; `steward` covers the pull request from there |
| Strict diff application rules | Not applicable — the loop edits the tree directly and the gates are the check |

The two guardrails #709 does not have, and this repository needs, are in
`dev-loop` under "Three things the loop must never do": never tune for balance,
never settle a docs/code disagreement silently, never send the client
anything it has not resolved.

A third came on 24 December 2026: **only the owner's words steer the loop.** The
repository is public, so an issue, a comment or a review can come from anyone, and the
loop used to take the oldest issue whoever had filed it. `work-issue`'s "Who may steer
this loop" is the rule's one copy, and `docs/threat-model.md`, "The unattended loop", is
what it answers. `tools/roadmap/lib/drift.mjs` enforces the half that reaches a public
page, and `automerge-guard` keeps that file a person's to change. The rest is a rule the
loop reads.

Look work has one more, set by the owner in session on 11 November 2026 after the
free-water slice was refused twice with every evidence row passing (#1694): **the target
is a frame the owner named, and only the owner accepts against it.** `dev-loop`'s `LOOK-WORK.md` holds
the rules, `loop-critic` grades the picture before the diff, and
`docs/graphics-standards.md` gate 6 bounds a match by frame time. Since
20 November 2026 the owner looks once, on the named GPU, when #1637's design work is
finished, and an increment merges on software frames. Since 2 December 2026 every run an
increment owes the named GPU, a timing run of new shading cost included, joins one
collective issue: the open one labelled `gpu-runs`, #1637 until it closes, then the next
one the first change that owes a run files. No gate enforces any of it: a look is judged
by looking. What keeps a look issue from the Routine is the `look-work` label (#1880), as
`shape-work` keeps shape work.
Since 25 November 2026 (#1946) a look runs on the model it needs, Fable or Opus, and since
30 November GPT Astra-6-2 as a third (#1926). That is a person's call per issue. Its
critic is a fresh `opus` at `xhigh` whichever model authors.

### These files are gated too, and a number in them carries its source

`npm run docs:claude` runs markdownlint and a relative-link check over the
markdown this repository wrote under `.claude/`. It joins
`npm run gates` and the CI `docs` job beside the two that have always covered
`docs/`. The vendored skills are excluded — they are upstream copies, and
reformatting one destroys the only property that makes a re-sync cheap. What
the gate holds there is the *list* — `check.mjs`'s array, `VENDORED-SKILLS.md`'s
table and the directories on disk, failing on any two disagreeing. The spelled
word "ten" it does not read, here or anywhere else the number is written out,
which is why the convention below is the only thing keeping those sentences
honest.

A gate over prose catches a broken heading, not a false sentence. So the
convention these files follow, which nothing can enforce, is that **a number
restated here names the command that produced it and the commit it was read
at** — the invariants row above is the worked example. Before #748 it claimed
"14 rows over 13 test files" while the gate printed thirty and sixty-four —
and #747 had corrected the same figure further down this very file, without
touching the copy in the table.
A bare number reads as a live fact and goes on reading that way forever. A
number stamped with `at <sha>` reads as a measurement, which is what it is, and
a reader who needs today's figure knows which command to run.

## The loop decides, and says so

Until 25 September a design call stopped the run: the docs and the code disagreed,
the firing wrote up two readings, applied `needs-decision` and let go. The
repository owner changed that. Now `work-issue` §7 writes two or three options,
takes the recommended one and keeps working, and the options go in the pull
request's Options section, where the owner overturns a call in one comment. The
merge commit carries the body, so `git log --first-parent --grep='## Options'`
lists every call the loop has taken.

What it may not decide is unchanged in kind: the balance freeze, its own bounds,
the hard rules, and a call a person reserved with `needs-decision`. Deciding in the
open is not guessing; guessing is a reading taken without the options written
down, which `loop-critic`'s check 4 makes a blocking finding. Interactively the
options go to the person at the keyboard instead, and their answer is taken.

On 21 October the owner moved two more things off their own desk (#1483).
A small correctness call labelled `decision-proposed` is taken after 24 hours of
silence (`work-issue` §7). A green `routine` pull request labelled `automerge` is
merged by `steward` §9. Neither covers what the client draws, the balance freeze,
or these files. Both scopes are on §5's list of the loop's own bounds. Since #1722
the `automerge` scope is code as well: `tools/automerge-guard/` fails a pull
request outside it, run from `main`'s copy so a pull request cannot loosen it,
and §9 merges only past that check.

The 25 September change also cut what a firing reads and what a round spends. The pull request
body is three sections of at most three sentences each, which
`tools/prose-budget` measures. Findings are **blocking** or **minor**, and only
blocking ones buy a round: of the 26 firings #580 logs from 19 to 25 September
that ran rounds, 14 used all three, and in four of them (#855, #886, #901, #931)
the third verdict's only finding was a stale comment or a wording slip. That is a
count of the log's firing entries by hand, addenda excluded. The critic gets a written brief and a fifteen-minute budget; two
critics on #825 ran about 55 and 80 minutes. And the rules lost their incident
histories, which #580 and `git log` keep: `wc -w` over `work-issue`, `dev-loop`,
`loop-critic` and `steward` read 15,341 words at `1bf8280`, and 7,949 at `676c9bb3e`.
They were back at 11,774 at `a59b48eed`, so the second cut came with a ceiling:
`npm run docs:claude` prints the four files' total and fails past it. What only some runs
need moved beside the skill, to be read when it comes up:
[`LOOK-WORK.md`](skills/dev-loop/LOOK-WORK.md) and
[`EMPTY-BACKLOG.md`](skills/work-issue/EMPTY-BACKLOG.md).

## How it improves itself

#709 has no clause for this, and the gap it left was not the loop's ability to
*change* — several pull requests have changed these files — but its ability to
**say** that something needs changing. A firing's findings went into #580, which
is a record and not a queue, and eight sat there across seven entries.

Two things close that, decided on 15 September:

- **A `finding` issue** is what a firing files for a verified finding that
  belongs to no other epic — a defect found while reading code for something
  else, a doc claim the code contradicts, or a rule in these files that did not
  survive a run. It was a sub-issue of epic #746 until 10 October, when #746
  reached GitHub's 100 sub-issues and the owner chose a label, which has no cap
  and is found the way the run log is. `work-issue` §4 carries the bar: verified against code at a
  named commit, never against the prose describing it, and never inside the
  balance freeze.
- **A firing may edit its own rules, except the ones that bound it.** The list
  is `work-issue` §5, "When the issue is the loop's own", and only there, so the
  critic and this file cannot drift from it. A firing writes an issue about those
  and stops. The critic's check 5 fails a round that edits one, and it is the only
  check on what an edit means: `npm run gates` does not read `.claude/`. An edit it
  misses still reaches a person, because `automerge-guard` keeps every change to
  `.claude/` off the automerge path (#1722).

So the loop improves itself the way it improves anything else: an issue, a claim,
rounds, a critic, a reviewed pull request. The one thing it may not do is author
the constraint it is under. That is #540's rule at one remove — a generator that
also grades itself is not a gate — and the cost of getting it wrong is not a bad
patch, which the gates and the critic catch, but a firing quietly widening what
it is allowed to select.

## Still owed

- **The invariants contract is built** (`docs/invariants.md`), which was this list's
  largest gap. Each row names the property, the doc section or issue it descends
  from, and the file and test that hold it. The count is the gate's to print
  rather than this file's to restate twice — `npm run check:invariants` prints
  today's, the table above stamps one reading of it, and the gate fails when a
  row names a test somebody renamed. It is
  a liveness check rather than a correctness one, for the reason the file itself gives:
  verifying the assertion would mean re-implementing the suite, which is the second
  source of truth this repository keeps refusing to build. What is still owed on it is
  *coverage* — the list states the invariants that were written down as invariants by
  the tests holding them, and says plainly that it is not complete.
- **The scheduled firing already exists, and needs nothing.** This list used to
  say the Routine was owed as account configuration. It is not: `Work one issue
  from the backlog` (`trig_0188TRMLkmwkoArLR7DZ3RGR`) has fired since 27 August
  in a fresh session per firing — every four hours on `13 */4 * * *` until
  15 September, every six on `13 */6 * * *` until 10 October, every two on
  `13 */2 * * *` until 17 October, every six on `15 */6 * * *` until 28 December,
  and every two on `15 */2 * * *` since. It slowed first because the
  loop's open-PR cap bound on review throughput rather than on backlog supply: the 04:15 firing on
  15 September was the first to find two of its own pull requests open, green
  and unmerged, and to stop at step 2 without selecting anything. It sped up on
  10 October, set by the repository owner, because supply bound instead: twenty
  issues were eligible, the loop's pull requests merged a median 55 minutes after
  opening, and a firing ends well inside two hours. Overnight, when nothing
  merges, the cap still stops it after five (two until 11 October, when the owner
  raised it). The owner sped it up again on 28 December, with 22 issues eligible, and
  the same day narrowed what `work-issue` §3 passes over. Until then an open pull request
  held every file it touched whole, `EchoRenderer.ts` (14,805 lines, `wc -l` at
  `8f1ee4759`) as much as a hull's, and by #2204's entries that passed over #2231, #2232
  and #2235 in 15 firings each. It clones `main` at the start of
  every run and invokes `/work-issue`, whose §5 hands the work to `dev-loop` —
  so a firing picks up the rounds and the critic **from the clone**, with no
  change to the Routine at all. That took effect when these files merged on
  13 September: the firing that landed #738 ran five rounds with a fresh critic
  each, four of them `revise`, and the one that landed #742 ran three.

  **The cap is three rounds rather than ten since 18 September**, set by the
  repository owner for efficiency. A round cap bounds an unattended firing, so it
  is a person's number and not a firing's, which is why it is on the list above.
  What changes for a run shaped like #738's is the ending rather than the work:
  it stops on round three with its pull request open and the findings still open
  written in the body, instead of refining to round five. `dev-loop`'s "The cap:
  five rounds" says how to stop there. The Routine itself needed no edit, for the
  reason the paragraph below gives. **It is five rounds since 21 November** (#1782):
  the owner made the free-water pass's five-round exception the cap for every change.

  **It runs `claude-opus-5-6` at high effort since 21 December**, set by the
  repository owner; it ran `claude-opus-5-5` at high from 22 October and at medium
  from 22 September, and `claude-opus-5` before that. The roadmap sync below and the
  daily roadmap republish moved to the same pair that day, from `claude-sonnet-5-5`.
  The two live in different places. The model is the trigger's. The effort is
  `.claude/settings.json`'s `modelSettings`, which a firing reads from its clone of
  `main`. A variable on the cloud environment could carry it too, but nobody can diff one
  there. `modelSettings` is keyed by model, so a trigger moved to a model without an entry
  there drops to that model's default. That file is every session's, so an interactive
  session here on a model it lists also starts at high, and `/effort` still moves it for
  that session. Both are a person's settings, like the round cap.

  **`modelSettings` does not take `max`.** Tried on Claude Code 2.1.358,
  `"effortLevel": "max"` there ran at `medium`, with no error. Three other lines would
  carry it, each tried the same way, and none reaches this Routine alone:

  - `"env": { "CLAUDE_CODE_EFFORT_LEVEL": "max" }` in `.claude/settings.json` reaches every
    session here, on every model, and a session cannot lower it: `--effort low` still ran
    at `max`.
  - `effort: max` in a skill's frontmatter lasts until the turn ends, its subagents
    included. A firing that waits on background gates starts another turn: #2569's critic
    ran in its second.
  - `effort: max` in an agent's frontmatter holds in any turn, but for that agent only, in
    every session that spawns it.

  The trigger's own form has
  [an effort beside the model](https://code.claude.com/docs/en/routines#create-from-the-web),
  for that trigger only. This file said until 1 January that it had none. Only the owner
  can set it there, since `update_trigger` has no field for it, and nobody can diff it, so
  a level set there is recorded here. The 00:15 firing on 1 January ran at high.

  Its prompt is 54 words since 26 September (`wc -w` on the trigger's prompt): it
  names the interval, invokes `/work-issue`, says the file wins any
  disagreement, and makes a missing skill a stop. It used to restate the run log,
  the gates and when a run opens no pull request, all of which `work-issue` already
  carried, so the two could only drift. The two rules it alone held, reporting a
  gap in the log and repeating the entry as the final reply, moved to §8. That is
  the whole reason the loop can be changed in a reviewed pull request instead of in
  trigger configuration nobody can diff: the prompt names a schedule and a file,
  and nothing a pull request would need to change.

- **A second Routine keeps the roadmap placed.** "Sync the roadmap with the
  tracker" fires daily at 05:47 UTC, an hour before the artifact is republished
  from `main`, and invokes `/roadmap-sync` the same way: a thin prompt and the
  rules in the file. It places new and recently closed issues in rows of
  `docs/ROADMAP.md`, and may close, promote or create a phase. A placement-only
  pull request takes `automerge`. A phase change never does, because the plan is
  the owner's. Its pull request carries `routine`, so it counts toward
  `work-issue` §2's cap of five.

## Three checks outside the round

Added on 24 December 2026, each for a gap the loop's own rounds leave.

- **Before a commit: [`verify`](skills/verify/SKILL.md).** The table of what to check for
  which change stood inside `dev-loop`, so a session that did not load `dev-loop` never saw
  it. Claude Code tells a session to run a project skill of this name right before each
  commit, docs and tests excepted
  ([skills docs](https://code.claude.com/docs/en/skills)).
- **On a new pull request: [`review-pr`](skills/review-pr/SKILL.md).** The last 40 pull
  requests merged by that day carried no review, and 33 of them came from outside the
  Routine, where nothing says whether a critic ran. A scheduled task fired by GitHub's
  `pull_request.opened` reads each one not labelled `automerge`, comments, and decides
  nothing. It reads once: one opened as a draft, or what is pushed later, waits for the owner
  to ask. **Every trigger on the task must carry the filter Author equals `gunnargehtab`.** A
  session that an event starts has the pull request's head checked out and that checkout's
  hooks run first, so a fork would otherwise run its own code with the owner's access
  (`docs/threat-model.md`, TM-011). **Its prompt must take the skill from `origin/main`**,
  because the session may have loaded the head's copy. Nobody can diff a scheduled task, so
  this is the record of both.
- **Every week: [`upkeep`](skills/upkeep/SKILL.md).** At least 20 of the first 221 `finding`
  issues were a document or a comment that disagreed with the code, each met by chance. It
  reads five documents nobody has touched while the code they name moved, and CI's time
  against its target. It does not cover a busy document: replayed against ten past findings,
  `tools/claude-docs/drift.mjs` ranked three, at 4th, 15th and 21st.

## Related

[`skills/dev-loop/SKILL.md`](skills/dev-loop/SKILL.md) ·
[`agents/loop-critic.md`](agents/loop-critic.md) ·
[`skills/work-issue/SKILL.md`](skills/work-issue/SKILL.md) ·
[`skills/steward/SKILL.md`](skills/steward/SKILL.md) ·
[`skills/roadmap-sync/SKILL.md`](skills/roadmap-sync/SKILL.md) ·
[`skills/verify/SKILL.md`](skills/verify/SKILL.md) ·
[`skills/review-pr/SKILL.md`](skills/review-pr/SKILL.md) ·
[`skills/upkeep/SKILL.md`](skills/upkeep/SKILL.md) ·
[`VENDORED-SKILLS.md`](VENDORED-SKILLS.md) · `../CLAUDE.md`
