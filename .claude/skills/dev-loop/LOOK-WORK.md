# Look work: the frame is the target

[`dev-loop`](SKILL.md) sends a change here when it is accepted on how a frame reads: light,
water, surfaces, effects, and the assets a look needs. A panel, a mark or a readout is not
look work, and `docs/ui-ux.md` still targets those. The owner set these rules in session,
from 11 November 2026 on, after a slice was refused twice with every evidence row passing
(#1694): the loops had built against written rules that could not produce the look.

The round, the critic, the cap and "Three things the loop must never do" are `dev-loop`'s,
unchanged. What changes is what a round is graded against.

## The target

- **A frame, locked first.** One reference image the owner named, committed under
  `docs/screenshots/` with the camera it is judged at. No look work starts without it. A
  brief may explain the frame; it never replaces it.
- **The frame comes before the SPEC.** Build to a frame the owner accepts, then write the
  look's numbers into `docs/` from it, in the pull request that promotes it. Until then they
  are TUNABLE and live in every match, since there is one graphics standard
  (`docs/graphics-standards.md` gate 6), and the doc says
  the look is in development. This does not reach the laws: what no look may do is in
  `docs/art-direction.md`, "Two layers, two laws", and changing that is still a doc first
  and the owner's call.

## The evidence

- **Look at your own frames.** A session that cannot open an image does no look work. It
  says so and stops.
- **Three frames and a clip.** Home, close and survey beside the target at the same cameras,
  with the HUD present, and one clip of the camera moving. Frames handed for acceptance are
  taken on a real GPU. A software rasteriser's frames may guide a round; they are labelled
  so and never offered for acceptance. Colour-vision palettes, reduced motion and the GPU
  station table run once, at promotion.
- **The chart does not move.** Each increment shows the campaign board's chart unchanged, as
  its non-target control: the one view the lit world does not reach, named here so that no
  author picks the frame that grades them. `docs/screenshots/one-standard/board.mjs` takes
  it. A look for one map shows another map unchanged as well, and one for own hulls a
  contact's hull. Some changes reach a control by what they are, as gate 4's recolour moves
  every hull (#2161), and a prop's model or a biome's fill moves the chart. Each says so in its
  pull request and owes no unchanged frame of what it moves.
- **A claim a script can measure carries the script.** A frame unchanged is a pixel
  difference from `main` at the same camera, beside two takes of `main` for the noise. A
  cost is gate 6's reading, and an edge is a profile across it. The difference and the
  profile are `tools/render-stack/framediff.mjs`, not a script of the round's own: `--floor`
  puts the second take in the same table, and both takes are committed beside the frames.
  The evidence names the command and its output, and the critic re-runs it rather than
  judging by eye. A claim only an eye can make stays a frame for the owner.

## GPU runs join one collective issue

It is the open one labelled **`gpu-runs`**: #1637 until it closes.

- A look increment goes up and merges on a software rasteriser's frames, labelled so. Its
  numbers stay TUNABLE and in development, and its issue closes when its pull request merges.
- What it owes the named GPU is a comment on the collective issue naming the pull request,
  the run and its commands: frames for acceptance, gate 6's 8 ms, or the unpaced, queued
  timing run an increment that adds a pass or per-fragment work owes. The pull request says
  the run is owed there, never waits on it, and never lists it under `## Open findings`.
- When no open issue carries the label, the first change that owes a run files the next, an
  unattended firing included, labelled `gpu-runs` and `needs-hardware` and assigned to the
  owner. A firing may apply those two labels on that issue alone.
- The owner takes a collective issue's runs together: #1637's when its design work is
  finished. A timing run is a reading, not acceptance, and placement alone owes none.

## The owner's calls

- **Acceptance is the owner's.** No loop, critic or reading accepts a look, and a merge is
  not acceptance. A round ends with its frames in the pull request, and the look is done
  when the owner says so: on the collective GPU issue when they take its runs. Unattended, a
  session may build a look increment; it never accepts or promotes one.
- **A refusal names one cause.** When the owner refuses a frame, write the one cause that
  produces their remarks before filing anything. On #1694 the first refusal became one issue
  per remark, each closed, and the frame was refused again two days later.
- **Every call goes to the owner on one page.** A look to accept, a frame sent back, a pick
  between options, a grant of rounds: every art and visual-design call, look work or not, is
  put on *Look Calls*, a private claude.ai artifact only the owner opens
  (<https://claude.ai/artifact/1DeBPjrFopEx11hZkk4EQf>, slug
  `01c3d674-cab8-44d2-b62e-03fabb481238`). Each call carries the frame it is judged on, tagged
  GPU or software, at most four options with a lean, and the model that builds each answer.
  The owner picks there and pastes the answers into a session. That session records each on
  its issue and on the collective GPU issue, then moves the call to the page's Settled log
  with its date and frames. The session that puts or settles a call updates the page with
  the artifact tools (`read_artifact`, then `edit_version`, or `publish_files` to add a
  frame). One without them says so on the collective issue, and the next session that has
  them brings the page up to date.

## Who builds it, and who grades it

- **A look runs on the model it needs.** Fable takes a look that has to be invented: a new
  rule in `docs/art-direction.md`, or a frame the owner has refused. Opus takes one whose
  cause or rule is already set: a shadow's edge, a pass inside gate 6's 8 ms, a placement by
  a written rule. GPT Astra-6-2 takes one when the owner names it for that issue (#2007),
  and reaches the repository through GitHub Copilot, which is not documented to find
  `.claude/agents/`. A change to a hull's shape is `shape-work`, under the design model of
  record. Whoever files a look issue names its model in the body. When it names none, the
  session that takes it says which and why in the pull request.
- **The Routine does not take it.** A look issue carries the **`look-work`** label and stays
  assigned to the owner until a session takes it. Whoever files the next look step labels
  and assigns it the same way. A firing that finds its issue is look work without the label
  applies it, stops and releases it. Nothing removes the label but a person.
- **The critic is a fresh `opus` at `xhigh`, whoever authored.** Spawn it with
  `effort: xhigh`; on an Astra round a Claude Code session spawns it. The owner turned down
  a Fable critic for Opus rounds: Fable's tokens go to the looks it authors, and the owner's
  acceptance is what grades the look. On #1892 both critics at `xhigh` refused on a blocking
  finding that one at `high` passed; on #1907's one-line gate the levels matched. Over both
  rounds `xhigh` took 1.55 times the tokens (#1946).

What the critic grades a look on is in its own file, [`loop-critic`](../../agents/loop-critic.md)
check 2.
