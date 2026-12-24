# REVIEW.md

What a review of this repository reports, and how severe each finding is. Claude Code
Review and `/code-review` read it, and so does `loop-critic` on every `dev-loop` round.
Each reads the copy on `main`, so a pull request cannot loosen the rules that judge it.

## Always Important

Failure here means a player learns what the Echo Layer did not resolve for them, or a
number moves without the doc it comes from. Each of these is Important, however small
the diff:

- **Server-authoritative.** Unresolved world state reaches the client: a raw entity id
  where a per-observer handle belongs, schema state that should be a per-observer
  message, or a debug path that ships.
- **Constants in one place.** A tuning number written inline rather than in
  `packages/shared/src/constants.ts`, a SPEC constant moved without its doc section, or
  a derived value such as `BASE_THRESHOLD` hard-coded to pass a test.
- **The wire.** A message in one of `packages/shared/src/wire.ts`'s three tables and not
  the others, or a message name written as a string literal anywhere else.
- **The two clocks.** Work added to the 60 Hz step or the 2 ms Echo pass, asserted on a
  stopwatch rather than on counted work.
- **Import extensions.** `.js` in `packages/shared`; the real extension in
  `packages/backend` and `packages/frontend`.
- **The balance freeze.** A number tuned toward an outcome, or a baseline refreshed to
  chase a guard-rail. Do not suggest a balance change yourself, as `CLAUDE.md` explains.
- **A call taken silently.** The diff picks one reading of a doc that disagrees with
  the code, and writes no options down.
- **A false sentence.** A count, path or behaviour, stated in a comment, a doc or the
  pull request body, that the code at this commit contradicts.

## Evidence

A claim about behaviour names a file and a line. When a bug is one case of a pattern,
say so and name the other places it occurs.

## When these change, check this

- `packages/backend/src/sim/systems/echoLayer.ts`, or what it sends: the handles still
  cannot be counted into a map-wide total.
- A count in prose, such as rows, holders or messages: recount it against the code.
  Copies of one figure in two places drift apart.
- `.claude/hooks/session-start.sh`: a lockfile the session already changed survives a
  resume.
- An HTTP route, `deploy/`, a workflow, or what the unattended loop reads or may merge:
  the rows it touches in `docs/threat-model.md` still read true.

## Skip

Lockfiles; generated files such as `packages/frontend/src/game/hullOutlines.generated.ts`;
committed GLBs and baked maps, which `hull-intake` and `npm run check:models` judge; the
vendored skills listed in `.claude/VENDORED-SKILLS.md`; and anything CI already checks:
formatting, lint, types, links and the paths prose names.

## Nits

Style and naming are Nits. Report five at most. When nothing is Important, say so in one
line.
