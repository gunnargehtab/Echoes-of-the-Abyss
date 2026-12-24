---
name: dev-loop
description: Run one change as a closed loop — build against an authored target, pass the gates, have a fresh critic grade it, refine, and stop on a written criterion. Use when one pass will not get a change right, when asked to iterate or refine until something is correct, and as work-issue's inner loop. Prefer it over open-ended iteration.
---

# Running a change as a closed loop

The inner loop. [`work-issue`](../work-issue/SKILL.md) picks the issue and opens
the pull request; [`steward`](../steward/SKILL.md) drives it to green. This file
takes one change from "claimed" to "correct" in at most five rounds, each graded
by a fresh [`loop-critic`](../../agents/loop-critic.md).
[`.claude/AGENTIC-LOOP.md`](../../AGENTIC-LOOP.md) records where the shape came
from and where each guardrail is enforced.

## The target is authored, not invented

`docs/` is the design bible and code transcribes it. Locating the target is the
first step of every round:

| Kind of change | The target is |
| --- | --- |
| A mechanic, a unit, an economy path | The `docs/` section that specifies it, and the SPEC constants that cite it |
| A mission | `docs/mission-<name>.md`, beat by beat |
| A screen or a panel | The numbered section of `docs/ui-ux.md` it implements |
| Anything visual | The gates in `docs/graphics-standards.md`, and the committed concept art and renders in `docs/concept-art/`, never a fresh generation |
| A look | Its target frame, locked first ("Look work", below) |
| A hull, structure or prop | Its `UNIT —` or `STRUCTURE —` block in `docs/asset-prompts-3d.md` |
| The mix | `docs/audio-direction.md`, against readings from `tools/audio-meter` |
| Tooling, CI, these files | The issue's acceptance criteria, and the file's own header |

**A target that is missing, or reads two ways, is a design call.** Write the options and a
recommendation the way `work-issue` §7 says. Unattended, take the recommendation;
interactively, put them to the person at the keyboard and take their answer. If the
decision is that the doc is wrong or silent, amend the doc section first, then build
against it. Never build against a reading you did not write down.

A staged visual reboot starts with [art direction](../art-direction/SKILL.md): one shared
brief that the game, map, world, unit and material workflows feed. Those specialists do not
start additional loops, and the playable target and their concrete outputs are recorded
together, as in `docs/visual-reboot.md`.

## Look work

A change accepted on how a frame reads: light, water, surfaces, effects, and the assets a
look needs. **Read [LOOK-WORK.md](LOOK-WORK.md) before anything else.** The target is a frame
the owner named, locked first; only the owner accepts against it; and the unattended Routine
does not take it. Two of its parts bind any other change too: a run owed to the named GPU
goes on the `gpu-runs` issue, and any art or visual-design call goes to the owner on *Look
Calls*.

## The round

Seven steps, cheapest failure first.

1. **Read the target**, the section itself, not your memory of it. **Then read the code for
   anything the change will state as fact**: a comment, a doc line, a label, a sentence in
   the pull request. The target says what the game *should* do; only the code says what it
   *does*, and an issue body describes a past state in the present tense. False sentences are
   the finding this loop's critics raise most. **For a `fix:`, read the history too**, over
   the files the fix touches:
   `git log --first-parent --since=30.days.ago --format='%cs %h %s' origin/main -- <files> | grep ' fix'`.
   Two earlier fixes there to the same property make that property, over its whole input, the
   target, and the pull request adds or extends a `docs/invariants.md` row instead of proving
   one more case. That is not widening the change.
2. **Implement** one self-contained increment, not the whole issue.
3. **Self-validate** with `npm run gates`. Iterate with `-- --only=`; drop the filter before
   the round ends. Run it; never predict it. A full run can outlast the 600-second foreground
   limit, so start it with `run_in_background` and act on its notification. The stop hook's
   "unpushed commits" nag while it runs is expected: push once it is green.
4. **Capture evidence** that shows the change does what the target says: the row of
   [`verify`](../verify/SKILL.md)'s table for what changed. A `fix:` shows its test
   failing first, as that skill says.
5. **Critique.** Spawn a fresh `loop-critic` with the brief below.
6. **Address the verdict.** Fix each finding, or write down why it is wrong. A `stop` verdict
   ends the loop now: under `work-issue`, stop per its §7.
7. **Check the exit criteria.** Not met and not stalled: back to step 2.

Steps 3 and 5 do not substitute for each other. Green gates say nothing about the
doc; a passing critic says nothing about the build.

### The critic's brief

The critic reads what you hand it, and a vague brief costs it an hour. Give it,
as text:

- **Target:** the doc path and section, or the issue's acceptance criteria. For look
  work, the target frame's path and the paths of the round's frames.
- **Diff:** `git diff origin/main...HEAD` right after `git fetch origin main` (a
  stale ref turns fourteen files into four hundred), or name the base sha; from
  round 2, also the delta since the last verdict (`git diff <sha>..HEAD`).
- **Evidence:** the commands you ran and their output, among them a fix's red run or
  its line saying why none can exist; the gates' summary line.
- **Decisions:** the options you wrote and the one you took, if any.
- **Previous verdict**, verbatim, from round 2 on. Never its context.

## The critic is a separate agent

One fresh `loop-critic` per round, never resumed, never a section of this file applied to
yourself. **A generator that also grades itself is not a gate** (#540).

- **It does not edit.** It has no `Edit` or `Write`, and uses its `Bash` only to re-run
  evidence. A critic that fixes what it finds is grading its own fix.
- **It starts fresh.** Pass the previous verdict as text so it can see what survived; never
  its context. By round three the author has talked itself into the approach.

It is pinned to the strongest model rather than a different one: a correctness blind spot is
this session's conviction, not the model's taste.

## Findings have a severity

The critic marks each finding **blocking** or **minor**.

- **Blocking:** behaviour differs from the target, an acceptance criterion is
  unmet, a hard rule is broken, evidence does not reproduce, a decision taken
  without options, or a false sentence another text or a test relies on.
- **Minor:** a local fix checkable by reading it alone — a stale comment, a wording
  slip, a false aside nothing depends on, a missing line of the PR body.

Only blocking findings earn another round. Minor ones are fixed straight away and
checked by the verification pass. A round whose findings are all minor is the last
round.

## Exit criteria

These say when to stop *iterating*. The pull request opened at the first increment that
stood on its own. Stop when **all** hold:

- `npm run gates` is green, every gate.
- The last verdict is **pass**, or its open findings are minor and fixed, or carry a written
  reason.
- Every acceptance condition **the issue states** is met, with evidence for each, and for a
  repeat fix step 1's whole property with its row. Not a stricter bar you set on the way: a
  critic calling a bar self-imposed is a stop signal, not a finding.
- The change is still one instalment.
- The verification pass has covered every edit made after the last verdict.
- For look work, the round's frames stand beside the target frame in the pull request, and
  what it owes the named GPU is posted on the collective GPU issue. The owner's acceptance is
  not a criterion a loop can meet: stop there.

Do not run a round for polish. There is no score to maximise.

### The verification pass

Every loop ends on edits no critic saw. Before stopping, check just those edits against four
questions. No new scope, no spawned critic, not a round:

- does each fix do what its finding asked;
- does it break a case that used to hold;
- does the positive control still pass;
- did it touch anything its finding did not name?

A stall verdict stops the refining; it does not review the last edit. On #738 the unreviewed
last edit was the fault, past eleven green gates.

### Stalls

**Two rounds that close no blocking finding** mean the approach is wrong. Reconsider once:
re-read the target and say what about the current shape cannot satisfy it. If the new
approach also closes nothing, the loop is stalled: report what you tried and what the critic
keeps saying. Under `work-issue` that is §7's "does not converge" case.

### The cap: five rounds

**Five rounds per change, hard.** A person set it (#1782), and a firing may not raise it. The
fifth round ends one of two ways:

- **Exit criteria met:** done.
- **Not met:** run the verification pass anyway, push what is green, and list the open
  findings under the pull request body's `## Open findings`, as the critic worded them. If
  any is **blocking**, mark the pull request a draft (`update_pull_request` with
  `draft: true`): a person then merges past it knowingly or not at all. If it merges anyway,
  `steward` §8 files them. Nothing landable at all is `work-issue` §7's "does not converge".

Do not buy a round back by skipping the critic, folding two increments into one round, or
calling the verification pass a round. Interactively, the person at the keyboard may grant a
sixth; unattended, five is the end. Any exception is a person's to write here.

## Guardrails

- **One increment per round.** A diff reaching beyond the round's target is split.
- **Never widen the change to satisfy a finding.** A finding about code the change does not
  touch goes in an issue labelled `finding` (`work-issue` §4).
- **Push at every self-contained step.** An unpushed round is lost with the container.

## Three things the loop must never do

- **Never tune for balance.** `CLAUDE.md` freezes it. No exit criterion is a win
  rate, and a breached guard-rail in `docs/economy.md` §9 is recorded and left. A
  correctness fault — a navy that cannot pay for its roster — is still a bug.
- **Never settle a docs/code disagreement silently.** Decide it in the open per
  `work-issue` §7: options in the pull request, the recommendation taken (or,
  interactively, the person's answer), the doc amended first when the doc is what
  changes.
- **Never send the client anything it has not resolved.** Not temporarily, not
  for easier evidence, not behind a debug flag.

## Working files, and what GitHub gets

Scratch (screenshots, harness output, the verdict you are acting on) goes in `.dev-loop/` at
the repository root, which is gitignored. A screenshot that belongs to the change goes in
`docs/screenshots/`; a scenario worth keeping goes in `tools/echo-sim/scenarios/` beside its
expected output.

Evidence is long because the critic reads all of it. GitHub gets the conclusion, in the
template's shape. One round and five rounds produce the same body.

## Related

`.claude/AGENTIC-LOOP.md` · [`work-issue`](../work-issue/SKILL.md) ·
[`steward`](../steward/SKILL.md) · [`verify`](../verify/SKILL.md) ·
[`loop-critic`](../../agents/loop-critic.md) ·
[`balance-run`](../balance-run/SKILL.md)
