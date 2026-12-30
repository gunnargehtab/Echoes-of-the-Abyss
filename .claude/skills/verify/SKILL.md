---
name: verify
description: Check a change in the thing it changes, the running game or its harness, before committing it. Use right before each commit that touches code, and whenever a sentence says something works. Names what to check for each kind of change.
---

# Verify a change

A green suite says the code agrees with its tests. This says the change does what it
was for. It is a check rather than a round: find the row, run it, look at what came
out, commit.

Claude Code tells a session to run a project skill of this name right before a commit
that touches more than docs or tests. Pass straight through when the commit only merges
`main`, or when the row already passed on this exact tree.

## What to run, by what changed

Run every row that applies.

| What changed | Run |
| --- | --- |
| Echo Layer, detection, propagation | A `tools/echo-sim` scenario, committed beside its `.expected.json` |
| Simulation, missions, combat | The backend test file, alone: `npm -w packages/backend exec -- node --import tsx --test test/<file>.test.ts` |
| The room, the wire, an HTTP route | Its backend test file, and [`run-game`](../run-game/SKILL.md)'s default drive, which joins a real room and fails on any console error |
| Anything rendered, HUD or world | A screenshot through [`run-game`](../run-game/SKILL.md), against a real match |
| A look | `dev-loop`'s "Look work": three frames beside the target frame, one clip, and a control frame left unchanged, which a change to gate 4's recolour does not owe |
| A shader on a material already drawn | Frames at `tools/render-stack/capture.mjs`' four cameras, on and off, and gate 6's queued `avgGpuMs` from an unpaced run on the named GPU, owed on the collective GPU issue (`dev-loop`, "Look work") |
| A screen, a panel, a control | Its frontend test, plus the accessibility path (`docs/ui-ux.md` §11) |
| A hull, structure or prop | [`hull-intake`](../hull-intake/SKILL.md)'s bake and report; for an existing model, `node tools/hull-models/diff.mjs <slug>`, the lit sheet `node tools/hull-renders/inspect.mjs <slug> --before <base-sha>` and the sweep `node tools/hull-models/contacts.mjs <slug>` |
| The mix | `tools/audio-meter` readings, one bus at a time and as a scene |
| A performance path | Counted work (`Match.worstStepWork`, `Match.contactPathWalksLastPass`, nodes per tick), never a stopwatch |
| A tool, a gate, a hook, a workflow | The thing itself, on one input that must pass and one that must fail |

**A frame nobody opened is not a check.** Open every screenshot, and read every number
against the doc line it is held to.

## A fix shows its test failing first

A test that passes before the fix proves nothing, so a `fix:` captures its test failing
with the fix undone, beside it passing. Write the test first and keep the red output, or,
once the fix is committed, run the test on the base's copy of the fixed files: check them
out with `git checkout $(git merge-base origin/main HEAD) -- <files>`, run it, and restore
them with `git checkout HEAD -- <files>`. On an uncommitted fix that first checkout
overwrites the fix. For a visual fix the before frame is the red run. Where nothing can
fail here, such as a fault only another platform shows, one line says why.

## Say what you saw

One line: the command, and what it showed. It is what the pull request's Solution and
`loop-critic` cite. A check that could not run is named as not run, with what stopped it.

## Related

[`dev-loop`](../dev-loop/SKILL.md) (the round this is step 4 of) ·
[`run-game`](../run-game/SKILL.md) · [`hull-intake`](../hull-intake/SKILL.md) ·
[`loop-critic`](../../agents/loop-critic.md)
