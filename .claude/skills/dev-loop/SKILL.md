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
| A look | Its target frame, locked first ("Look work" below) |
| A hull, structure or prop | Its `UNIT —` or `STRUCTURE —` block in `docs/asset-prompts-3d.md` |
| The mix | `docs/audio-direction.md`, against readings from `tools/audio-meter` |
| Tooling, CI, these files | The issue's acceptance criteria, and the file's own header |

**A target that is missing, or reads two ways, is a design call.** Write the
options and a recommendation the way `work-issue` §7 says. Unattended, take the
recommendation; interactively, put them to the person at the keyboard and take
their answer. If the decision is that the doc is wrong or silent, amend the doc
section first, then build against it. Never build against a reading you did not
write down.

A staged visual reboot starts with [art direction](../art-direction/SKILL.md):
one shared brief, with the game, map, world, unit and material workflows feeding it.
Those specialists do not start additional loops. The playable target and their concrete
outputs are recorded together, as in `docs/visual-reboot.md`.

## Look work: the frame is the target

The owner set this in session on 11 November 2026. The free-water slice had been refused
twice (#1694) with every evidence row passing: the loops built against written rules
that could not produce the look. **Look work** is a change accepted
on how a frame reads: light, water, surfaces, effects, and the assets a look needs. A
panel, a mark or a readout is not look work, and `docs/ui-ux.md` still targets those.

- **The target is a frame, locked first.** One reference image the owner named, committed
  under `docs/screenshots/` with the camera it is judged at. No look work starts without
  it. A brief may explain the frame; it never replaces it.
- **The frame comes before the SPEC.** Build to a frame the owner accepts, then write the
  look's numbers into `docs/` from it, in the pull request that promotes it. Until then
  they are TUNABLE, live behind the High graphics quality (`docs/graphics-standards.md`
  gate 6) unless the look changes gate 4's recolour ("Low does not move", below), and
  the doc says the look is in development. This does not reach the laws:
  what no look may do is in `docs/art-direction.md`, "Two layers, two laws", and changing
  that is still a doc first and the owner's call.
- **Look at your own frames.** A session that cannot open an image does no look work. It
  says so and stops. On #1637 one captured a baseline it could not view.
- **Evidence is three frames and a clip.** Home, close and survey beside the target at
  the same cameras, with the HUD present, and one clip of the camera moving. Frames
  handed for acceptance are taken on a real GPU. A software rasteriser's frames may guide
  a round; they are labelled so and never offered for acceptance. Colour-vision palettes,
  reduced motion and the GPU station table run once, at promotion.
- **Every GPU run joins one collective issue.** The owner set this in session: on
  20 November 2026, one run at the end of #1637 in place of a run after every increment,
  and on 2 December 2026, every run after it, the timing runs included. The collective
  issue is the open one labelled **`gpu-runs`**: #1637 until it closes. A look increment
  goes up and merges on a software rasteriser's frames, labelled so. Its numbers stay
  TUNABLE and in development, and its issue closes when its pull request merges. What it
  owes the named GPU is a comment on the collective issue naming the pull request, the
  run and its commands: frames for acceptance, gate 6's 8 ms, or the unpaced, queued
  timing run an increment that adds a pass or per-fragment work owes. The pull request
  says the run is owed there, never waits on it, and never lists it under
  `## Open findings`. When no open issue carries the label, the first change that owes a
  run files the next, an unattended firing included, labelled `gpu-runs` and
  `needs-hardware` and assigned to the owner, and every run after it joins that one
  until it closes. The owner allowed a firing those two labels on that issue alone on
  2 December 2026. The owner takes a collective issue's runs together: #1637's when its
  design work is finished. A timing run is a reading, not acceptance, and placement
  alone owes none.
- **Low does not move.** Each increment shows the Low quality's frame unchanged at the
  same cameras, as its non-target control. One look is excepted: a change to gate 4's
  recolour, which Low, High and the chart's sprites share, moves both qualities, says so
  in its pull request and owes no unchanged Low frame (the owner, 15 December 2026, #2161).
- **A claim a script can measure carries the script.** Low's frame unchanged is a pixel
  difference from `main` at the same camera, beside two takes of `main` for the noise. A
  cost is gate 6's reading, and an edge is a profile across it. The difference and the
  profile are `tools/render-stack/framediff.mjs` (#1952), not a script of the round's own:
  `--floor` puts the second take in the same table, and both takes are committed beside
  the frames, since #1892's floor quoted one that was not. The evidence names the
  command and its output, and the critic re-runs it rather than judging by eye. A claim
  only an eye can make stays a frame for the owner.
- **A refusal names one cause.** When the owner refuses a frame, write the one cause that
  produces their remarks before filing anything. On #1694 the first refusal became one
  issue per remark (#1749 to #1753), each closed, and the frame was refused again two
  days later.
- **Acceptance is the owner's.** No loop, critic or reading accepts a look. A round ends
  with its frames in the pull request, and the look is done when the owner says so: on
  the collective GPU issue when they take its runs, #1637's while that is open. A merge
  is not acceptance. Unattended, a session may build a look increment; it never accepts
  or promotes one.
- **Every call goes to the owner on one page.** The owner set this in session on
  13 December 2026. A look to accept, a frame sent back, a pick between options, a grant
  of rounds: every art and visual-design call is put on *Look Calls*, a private claude.ai
  artifact only the owner opens (<https://claude.ai/artifact/1DeBPjrFopEx11hZkk4EQf>,
  slug `01c3d674-cab8-44d2-b62e-03fabb481238`). Each call carries the frame it is judged
  on, tagged GPU or software, at most four options with a lean, and the model that builds
  each answer. The owner picks there and pastes the answers into a session. That session
  records each answer on its issue and on the collective GPU issue, then moves the call to
  the page's Settled log with its date and frames. The session that puts or settles a call
  updates the page with the artifact tools (`read_artifact`, then `edit_version`, or
  `publish_files` to add a frame). One without them says so on the collective issue, and
  the next session that has them brings the page up to date.
- **A look runs on the model it needs.** The owner set this in session on 25 November
  2026 (#1946), in place of routing every look to Fable on 11 November. Fable takes a look
  that has to be invented: a new rule in `docs/art-direction.md`, or a frame the owner
  has refused. Opus takes one whose cause or rule is already set: a shadow's edge, a pass
  inside gate 6's 8 ms, a placement by a written rule. A change to a hull's shape is
  `shape-work`, under the design model of record. GPT Astra-6-2 is a third, set by the
  owner on 30 November 2026 after #1926 ran on it (#2007). It has no kind of look of its
  own: the owner names it per issue, as either of the others, and it reaches the
  repository through GitHub Copilot, which is not documented to find `.claude/agents/`.
  Whoever files a look issue names its model in the body. When it names none, the
  session that takes it says which and why in the pull request.
- **The Routine does not take it.** A look issue carries the **`look-work`** label,
  which the Routine skips as it skips `shape-work` (#1880): the model is a person's call
  per issue, and the Routine is pinned to one. The issue stays assigned to the owner
  until a session takes it. Whoever files the next look step labels and assigns it the
  same way. A firing that finds its issue is look work without the label applies it,
  stops and releases it, so the next firing does not take it again. Nothing removes the
  label but a person.
- **The critic is a fresh `opus` at `xhigh`, whoever authored.** #540's rule is fresh
  context and no edits, and it holds for a look as for any change. On a Fable or an
  Astra round the critic is also a second model, and on an Astra round a Claude Code
  session spawns it. On an Opus round it is the same model, as on every
  change the Routine makes, and the owner's acceptance is what grades the look. The
  owner turned down a Fable critic for Opus rounds on 25 November 2026: Fable's tokens go
  to the looks it authors. Spawn a look round's critic with `effort: xhigh`. On 25
  November eight critics, four at each level, replayed the last rounds of #1892 and
  #1907 (#1946). On #1892 both at `xhigh` refused on a blocking finding, and each found
  one no `high` critic did; one at `high` passed it. On #1907's one-line gate the levels
  matched. `xhigh` took 1.55 times the tokens and 1.7 times the time, about 11 minutes.

The round, the critic, the cap and "Three things the loop must never do" are unchanged.
What changes is what a round is graded against.

## The round

Seven steps, cheapest failure first.

1. **Read the target**, the section itself, not your memory of it. **Then read the
   code for anything the change will state as fact** — a comment, a doc line, a
   label, a sentence in the pull request. The target says what the game *should*
   do; only the code says what it *does*. Issue bodies are the worst source: they
   describe a past state in the present tense. False sentences are the finding
   this loop's critics raise most. **For a `fix:`, read the history too**, over the
   files the fix touches:
   `git log --first-parent --since=30.days.ago --format='%cs %h %s' origin/main -- <files> | grep ' fix'`.
   Two earlier fixes there to the same property make that property,
   over its whole input, the target, and the pull request adds or extends a
   `docs/invariants.md` row instead of proving one more case. The orders panel took
   four fixes in five days (#1635 to #1671), each a case of one property. Step 1
   sets that target, so neither `work-issue` §7 nor the guardrail against widening
   counts it as widening.
2. **Implement** one self-contained increment, not the whole issue.
3. **Self-validate** with `npm run gates`. Iterate with `-- --only=`; drop the
   filter before the round ends. Run it; never predict it. A full run can outlast
   the 600-second foreground limit, so start it with `run_in_background` and act
   on its notification. The stop hook's "unpushed commits" nag while it runs is
   expected: push once it is green.
4. **Capture evidence** that shows the change does what the target says (below).
5. **Critique.** Spawn a fresh `loop-critic` with the brief below.
6. **Address the verdict.** Fix each finding, or write down why it is wrong. A
   `stop` verdict ends the loop now: under `work-issue`, stop per its §7.
7. **Check the exit criteria.** Not met and not stalled: back to step 2.

Steps 3 and 5 do not substitute for each other. Green gates say nothing about the
doc; a passing critic says nothing about the build.

### Evidence, by what changed

| What changed | Capture |
| --- | --- |
| Echo Layer, detection, propagation | A `tools/echo-sim` scenario, committed beside its `.expected.json` |
| Simulation, missions, combat | The backend test file, run alone: `npm -w packages/backend exec -- node --import tsx --test test/<file>.test.ts` |
| Anything rendered, HUD or world | A screenshot through [`run-game`](../run-game/SKILL.md), against a real match |
| A look | "Look work" above: three frames beside the target frame, one clip, and Low's frame unchanged, which a change to gate 4's recolour does not owe |
| A shader on a material already drawn | Frames at `tools/render-stack/capture.mjs`' four cameras, on and off, and gate 6's queued `avgGpuMs` from an unpaced run on the named GPU, owed on the collective GPU issue ("Look work") |
| A screen, a panel, a control | Its frontend test, plus the accessibility path (`docs/ui-ux.md` §11) |
| A hull, structure or prop | [`hull-intake`](../hull-intake/SKILL.md)'s bake and report; for an existing model, `node tools/hull-models/diff.mjs <slug>`, the lit sheet `node tools/hull-renders/inspect.mjs <slug> --before <base-sha>` and the sweep `node tools/hull-models/contacts.mjs <slug>` |
| The mix | `tools/audio-meter` readings, one bus at a time and as a scene, with and without `--profile` |
| A performance path | Counted work (`Match.worstStepWork`, `Match.contactPathWalksLastPass`, nodes per tick), never a stopwatch |

**A fix shows its test failing first.** A test that passes before the fix proves
nothing, so a `fix:` captures its test failing with the fix undone, beside it
passing. Write the test first and keep the red output, or, once the fix is committed,
run the test on the base's copy of the fixed files: check them out with
`git checkout $(git merge-base origin/main HEAD) -- <files>`, run it, and restore them
with `git checkout HEAD -- <files>`. On an uncommitted fix that first checkout
overwrites the fix. For a visual fix the before frame is the red run.
Where nothing can fail here, such as a fault only another platform shows, one line
says why.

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

One fresh `loop-critic` per round, never resumed, never a section of this file
applied to yourself. **A generator that also grades itself is not a gate** (#540).

- **The critic does not edit.** It has no `Edit` or `Write`, and uses its `Bash`
  only to re-run evidence. A critic that fixes what it finds is grading its own fix.
- **The critic starts fresh.** Pass the previous verdict as text so it can see
  what survived; never its context. By round three the author has talked itself
  into the approach, and fresh context is the cure.

It is pinned to the strongest model rather than a different one: a correctness
blind spot is this session's conviction, not the model's taste.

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

These say when to stop *iterating*. The pull request opened at the first
increment that stood on its own.

Stop when **all** hold:

- `npm run gates` is green, every gate.
- The last verdict is **pass**, or its open findings are minor and fixed, or
  carry a written reason.
- Every acceptance condition **the issue states** is met, with evidence for each, and
  for a repeat fix step 1's whole property with its row.
  Not a stricter bar you set on the way: a critic calling a bar self-imposed is a
  stop signal, not a finding.
- The change is still one instalment.
- The verification pass has covered every edit made after the last verdict.
- For look work, the round's frames stand beside the target frame in the pull request,
  and what it owes the named GPU posted on the collective GPU issue ("Look work"). The
  owner's acceptance is not a criterion a loop can meet: stop there.

Do not run a round for polish. There is no score to maximise.

### The verification pass

Every loop ends on edits no critic saw. Before stopping, check just those edits
against four questions — no new scope, no spawned critic, not a round:

- does each fix do what its finding asked;
- does it break a case that used to hold;
- does the positive control still pass;
- did it touch anything its finding did not name?

A stall verdict stops the refining; it does not review the last edit. On #738 the
unreviewed last edit was the fault, past eleven green gates.

### Stalls

**Two rounds that close no blocking finding** mean the approach is wrong.
Reconsider once: re-read the target and say what about the current shape cannot
satisfy it. If the new approach also closes nothing, the loop is stalled: report
what you tried and what the critic keeps saying. Under `work-issue` that is §7's
"does not converge" case.

### The cap: five rounds

**Five rounds per change, hard.** A person set it: three on 18 September, five on
21 November (#1782). A firing may not raise it. The fifth round ends one of two ways:

- **Exit criteria met:** done.
- **Not met:** run the verification pass anyway, push what is green, and list the
  open findings under the pull request body's `## Open findings`, as the critic
  worded them. If any is **blocking**, mark the pull request a draft
  (`update_pull_request` with `draft: true`): a person then merges past it
  knowingly or not at all. #923 merged at the cap with five blocking findings,
  and #943 and #945 then had to fix them. If it merges anyway, `steward`
  §8 files them. Nothing landable at all is `work-issue` §7's "does not
  converge".

Do not buy a round back by skipping the critic, folding two increments into one
round, or calling the verification pass a round. Interactively, the person at the
keyboard may grant a sixth; unattended, five is the end. Any exception is a person's
to write here.

## Guardrails

- **One increment per round.** A diff reaching beyond the round's target is split.
- **Never widen the change to satisfy a finding.** A finding about code the change
  does not touch goes in an issue labelled `finding` (`work-issue` §4).
- **Push at every self-contained step.** An unpushed round is lost with the
  container.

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

## The pull request is not the transcript

Evidence is long because the critic reads all of it. GitHub gets the conclusion,
in the template's shape: Problem, Options, Solution, three sentences each. One
round and five rounds produce the same body.

## Working files

Scratch — screenshots, harness output, the verdict you are acting on — goes in
`.dev-loop/` at the repository root, which is gitignored. A screenshot that
belongs to the change goes in `docs/screenshots/`; a scenario worth keeping goes
in `tools/echo-sim/scenarios/` beside its expected output.

## Related

`.claude/AGENTIC-LOOP.md` · [`work-issue`](../work-issue/SKILL.md) ·
[`steward`](../steward/SKILL.md) · [`run-game`](../run-game/SKILL.md) ·
[`hull-intake`](../hull-intake/SKILL.md) ·
[`balance-run`](../balance-run/SKILL.md) ·
[`loop-critic`](../../agents/loop-critic.md)
