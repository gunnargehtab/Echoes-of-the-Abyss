# Roadmap site

`docs/ROADMAP.md` rendered against live GitHub issue state, in two cuts: a **public** one for
GitHub Pages — the public face of the project until there is more to show than the roadmap —
and a **private** one with everything the tracker knows (#1357).

```bash
node tools/roadmap/build.mjs                                   # public cut, dist/roadmap
node tools/roadmap/build.mjs --private dist/roadmap-private    # private cut, as well or alone
open dist/roadmap/index.html
npm run test:roadmap
```

## The two cuts

The site is for players and the tracker is not, so one build reads GitHub once and writes
the page twice. The repository was private when that was decided (#1357) and is public now,
so what the public cut leaves out is engineering notes rather than a secret:

| On the page | Public cut | Private cut |
| --- | --- | --- |
| Phases, rows, progress, done or planned, rough edges | yes | yes |
| Issue numbers, links and titles | no | yes |
| The unplaced and unrecorded counts | no | yes |
| The render-stack audit, and the link to the repository | no | yes |
| Where it goes | GitHub Pages, once [switched on](#publishing-is-off-by-default) | the `roadmap-private` workflow artifact, and [a claude.ai artifact](#the-claudeai-artifact) |

`lib/render.mjs` makes the cut. Its `audience` option is `public` or `private`, and
`public` nulls the repository every tracker link is built from. `test/audience.test.mjs`
renders the real roadmap both ways, and fails if the public cut holds a GitHub link, an
issue title, or an issue number a reader can see. A bare build writes only the public cut,
so a forgotten flag never puts the private one where Pages looks.

### The claude.ai artifact

The private cut is also a private claude.ai artifact,
<https://claude.ai/artifact/GYxbhiaeGmGxdd4yNeU8fW>, which only its owner can open. The
Routine "Republish the private roadmap artifact", on the owner's account, keeps it current.
The artifact is the page alone. `--single-file` puts the font, icon and pictures
inside it as data URIs, since an artifact cannot load a file beside it. It leaves out the
audit, a second page; the workflow artifact has that.

A workflow cannot publish it. No public API publishes an artifact, and the GitHub Action
cannot use the Artifact tool. So the Routine runs daily at 06:47 UTC, from `main`:

```bash
NODE_USE_ENV_PROXY=1 node tools/roadmap/build.mjs --private <dir> --single-file
```

Then it republishes `<dir>/index.html` to the artifact's URL. A scheduled run may do that
unattended only when the publish is the page alone, which is the other reason for
`--single-file` ([routines](https://code.claude.com/docs/en/routines)). An API-fired run is
not on that list, so `pages.yml` does not fire the Routine.

## What is on the page

The roadmap is one page, written for a player rather than for the people building the game, in the
neon-noir register of `docs/style-neon-noir.md` under the Mouth lockup from `docs/naming.md`:

- **The lockup**, with the sounding: every seven seconds a pulse descends the bands, the
  throat answers, and one echo comes back out. The bands' resting order never changes —
  the mark still brightens downward, always — and the whole animation is off under
  `prefers-reduced-motion`.
- **The water** (`lib/ocean.mjs`) — the page is a dive. Scrolling descends from the Lid to
  the Mouth's floor at 4,410 m, each section starting at a depth the docs name: the Shelf's
  edge, the thermocline, the Abyssal line, the Lip. A gauge reads the depth and the water
  darkens downward. Five species of the Drift live at their working depths: lampfry scatter
  from the pointer and tetherjelly breathe in plain sight, while a Draymaw pack, two
  Hollows and a Sounder stay dark until a ping resolves them. The gauge's button, or a
  click on open water, pings: 900 m in cyan, the 2,400 m self-reveal in red. A Sounder
  answers a ping, a Hollow strikes at one close enough, and over the Mouth the echo comes
  back before the ping goes out. Sound is off until asked for. Under
  `prefers-reduced-motion` the water is drawn still and no ping is offered.
- **The game in numbers** — campaign missions, navies, maps (all counted from the
  repository at build time), roadmap percentage, phases finished.
- **What kind of game this is** — the five rules everything descends from.
- **Four navies, one argument** — a card per faction, in its own accent colour, each led by
  that navy's Cruiser photographed in the water it lives in, then **the fleet, as it renders
  today** — the roster contact sheet.
- **What you can play today**, then **Known rough edges** — the doc's status table, each
  row in player terms with the live state of the issue that tracks it, and in the private
  cut a link to that issue.
  A rough edge whose issue has closed reads as fixed, never as current.
- **What is next** — the phase the doc marks **Now** and the one marked **Next**, each with
  its **Done when** test, as a collapsible card with a player-facing title, its dates (Now
  only: Next has not started), its live count and **the rows still open**;
  group labels become sub-headings. The rows already done are rolled up behind a
  *"N already done"* line rather than listed, and a group with nothing left open becomes
  that one line carrying its own name — a section headed "what is next" that opened with
  fifty-six struck-through rows was mostly answering a question nobody asked. Nothing is
  lost: the roll opens, the Done filter opens every roll, a search opens the ones that
  match, and the card's count and bar say the number either way. Filter by planned or done,
  search, expand all; `#phase-N` deep-links open the phase. In the private cut, one line
  above the phases counts the owner's open issues the roadmap has not placed in a row yet, so the
  page never presents the rows as the whole of the work when they are not. It opens to list
  each one by number, title and link, so an issue filed today is on the next build's page
  before anybody writes it a row; the Planned filter and a search reach into that list too.
- **Later** — the doc's `## Later` section: parked and unscheduled work, grouped, and undated
  by definition, because a "since" date there would claim work that is not happening.
- **The road so far** — the finished phases, folded, then the milestone record. Nothing is
  rolled up here: every row a finished phase has *is* the record, and the card is folded
  already. Phase 0 is the first week of the project, and the sprint cards carry their real
  date ranges.

Phase dates are derived, never written down (`lib/dates.mjs`): a phase runs from the day its
first issue was filed to the day its last one closed, both read from the tracker, and a phase
with anything still open reads *since* that first day rather than inventing an end. The
footer says when the first issue on the whole roadmap was filed.

## The second page

`render-stack.html` is the **Abyss Render Stack**: #974's graphics audit, as the owner
published it on 27 Sep 2026. It is in the private cut only (#1357). It says what draws the game, where the frame falls short of
the concept art, and ranks eight upgrades by look per unit of work. The roadmap links it
under the fleet and in the footer.

It is a dated record, so `lib/renderStack.mjs` keeps the audit's words and readings as
written, and adds three things:

- **An as-of note** under the headline. It names the three findings the checkpoint
  (`docs/screenshots/issue-974/README.md`) corrected, rather than editing them into the
  audit.
- **A live tag per upgrade.** `UPGRADES` names the issue or pull request that tracks each
  rank, and the tag reads its state, so the page says what has landed since.
- **Its frames as files.** The audit embedded three crops. `FRAMES` names the repository
  files they were cut from, and the build copies those instead.

The audit loaded Google Fonts. This page uses the self-hosted display face and system faces
for the rest, so the site still makes no third-party request.

## Whose words these are

Six sources, and the split is the design:

- **`docs/ROADMAP.md` owns the structure.** Which phases exist, which issues sit in each,
  the status rows, the sprints. **Adding a row to a phase table is how you add an item to
  the site.**
- **GitHub owns the state.** Whether an issue is open or closed is not something a
  checked-in file can know.
- **`lib/content.mjs` owns the words.** The roadmap is written for engineers — "Echo pass
  scaling", "replace the O(maxEid) scans" — and a fan cares about neither. The content
  module carries a player-facing sentence for every row, keyed by issue number, plus the
  sections a fan actually came for. Every fact in it is transcribed from `docs/`; when a
  number moves in a doc, it moves here. A row with no sentence renders in the doc's own
  words and the build says so by name, and `test/parse.test.mjs` fails if any row of the
  real roadmap is uncovered — so a new row cannot reach the public page in engineering-speak.
- **`tools/hull-maps` owns the roster sheet.** `sheet.mjs` draws every navy's hulls and
  structures with the game's own sprite code into `docs/concept-art/roster-sheet.png`, and
  `build.mjs` runs it after every map bake. The site ships it as `roster-contact-sheet.png`
  (`lib/sheet.mjs`), so a re-bake changes the page without anyone touching this tool. Art
  PRs used to commit the sheet by hand under `docs/screenshots/`; none did after #466, and
  the page showed a fleet a quarter its size, which is why it is a bake output now.
- **`docs/concept-art/renders/` owns the portraits.** `tools/hull-renders` commits one beauty
  frame per hull per navy as `<kind>-<navy>.png`. The site takes one kind for all four navies
  (`portraitKind` in `lib/content.mjs`), copies those four frames as they are, and captions
  each from `tools/hull-renders/shots.mjs` — the table the renderer read — so the caption
  names the water the frame was shot in. A re-render changes the page with no edit here.
- **`lib/renderStack.mjs` owns the second page.** It holds #974's audit as written, so an
  edit there changes a dated record and should say so. Its frames come from where the
  repository keeps them, and its upgrade tags from GitHub, like every other state.

The parser (`lib/parse.mjs`) is small and strict on purpose: it reads exactly the shapes
the doc already uses — `## Phase N — Title` headings with `[#123](url)` table rows, the one
`## Later — Title` section, a bold `**Group label**` line between two tables, the
`**Closed.**` / `**Now.**` / `**Next.**` / `**Later.**` verdict a phase opens with, its
`**Done when:**` test,
the `| Question | Reading | Tracked |` table and the `- **lead** — detail` bullets under
"Where the build actually stands", `## Completed — Sprint N (when)` headings, and the
numbered sequencing notes — and ignores anything it does not recognise rather than
guessing. A generator that invented structure out of prose would put things on a public
page that nobody wrote. `test/parse.test.mjs` pins every one of those shapes, and also
parses the real roadmap so a doc edit that breaks the site fails `npm test` rather than
the Pages build.

Nothing about progress is stored anywhere. The page is a view.

## How it stays current

Each thing on the page has one owner, and each owner has a check:

| On the page | Read from | What catches drift |
| --- | --- | --- |
| Phases, rows, status table, sprints | `docs/ROADMAP.md` at build time | `npm run test:roadmap` parses the real doc; `pages.yml` rebuilds on every push that touches it |
| Open or done per row | the GitHub API at build time | `pages.yml` rebuilds when an issue is opened, closed, reopened or edited, and daily as a backstop |
| Player-facing words | `lib/content.mjs` | the test fails if any row, phase, group, status row or sprint of the real doc has no copy |
| Mission, map, navy counts | counted from the repository at build time | nothing to drift — they are not typed anywhere |
| The navy portraits | `docs/concept-art/renders/<kind>-<navy>.png`, captioned from `tools/hull-renders/shots.mjs` | `pages.yml` rebuilds when a render or the shot table changes; the test fails if any navy's frame is missing |
| The dive: depths, ping radii, the Drift | `lib/ocean.mjs`, transcribed from `docs/` | `test/ocean.test.mjs` reads `systems-depth.md`, `systems-echo.md`, `bestiary.md` and `glossary.md` back and fails on any moved number |
| The roster sheet | `docs/concept-art/roster-sheet.png`, baked with the maps | `test/sheet.test.mjs` fails when a map has changed since the sheet was baked, by the hashes in `roster-sheet.json`; `pages.yml` rebuilds when it changes |
| The render-stack audit | `lib/renderStack.mjs`, as written on 27 Sep 2026 | nothing, by design: it is a dated record, and the page says so under its headline |
| Each upgrade's state | the GitHub API at build time, for the issue `UPGRADES` names | `pages.yml` rebuilds on issue events; `test/renderStack.test.mjs` fails if a card loses its tag |
| The render-stack frames | `FRAMES`: Plate V, the Bathyarch Cruiser's portrait, #836's 12° Ventfront frame | `pages.yml` rebuilds when one changes; the test fails if any is missing |
| The dates each phase ran | issue `created_at` / `closed_at`, at build time | nothing to drift — no date is typed anywhere, and a phase with open rows says *since* rather than guessing an end |
| Open issues with no row | the GitHub API against the doc | the build log names them, and the private cut counts and lists them; one filed by anybody but the owner is in the log alone, by number (`docs/threat-model.md`, TM-012); epics and `routine-log` ledgers are not counted, being containers and records rather than missing work. An issue under an epic that has a row counts as placed — the doc gives an epic one row, not one per sub-issue |
| Closed work with no row | the same, for closed issues | the build log names them and the private cut's "The road so far" counts them, so the record says how much it leaves out; duplicates and issues closed as not planned are not work done, and one filed by anybody but the owner is not counted |

Two things stay on people, and a Routine does most of the first. **A new issue is not a row
until somebody adds one.** "Sync the roadmap with the tracker" runs the `roadmap-sync` skill
daily at 05:47 UTC: it places new and recently closed issues in rows, writes their copy, and
may close, promote or add a phase, all in one pull request. Until that merges, the private
cut lists every open issue of the owner's the doc does not place, but only under "not yet placed", never in
a phase. The build log names them too, and calls out separately the ones the doc does not
mention at all, so the list to work through is in the Pages run's log and in the local
build's output. And **numbers typed into the doc's prose** ("twelve issues are open")
are not read by anything; the page shows only the counted ones, and the prose is for the
doc's own readers to keep true.

The generator is dependency-free by design — a handful of plain modules under `lib/` — so
the site cannot fail to build because of something in `node_modules`. The two brand assets it
ships (the display font and the favicon) are copied from where the frontend already keeps
them, so there is one source for the logo.

## Running it without a token

It still builds. Every item renders as *unknown*, and the page says so at the top rather
than implying the work has not started. That keeps the generator runnable by anyone and
means a token outage produces an honest page instead of a broken build.

In this dev container, Node's `fetch` does not read the proxy environment that `curl`
uses, so a local run with a token needs `NODE_USE_ENV_PROXY=1`. GitHub Actions has no
proxy and needs nothing.

## Publishing is off by default

The site is the project's public face. Merging a workflow should never be the thing that
decides to put one up, so
`.github/workflows/pages.yml` builds both cuts and uploads each as an artifact on every
relevant change, and **skips the deploy** until someone knowingly turns it on:

1. **Settings → Pages → Source:** *GitHub Actions*
2. **Settings → Secrets and variables → Actions → Variables:** add `PUBLISH_ROADMAP` = `true`
   — on the **Variables** tab, not Secrets; at the repository level or on the
   `github-pages` environment, either works.

Until both are done the workflow is still green — an un-enabled Pages setup should not be
a red X on every push. The deploy job's first step prints what the check saw, so a skipped
deploy says why in its log.

## What gets published

The public cut, and only that: what is already in `docs/ROADMAP.md`, the open or closed
state and the open/close dates of the issues it links (never their numbers or titles),
the player-facing copy in `lib/content.mjs` (itself transcribed from the design docs), the
mission and map counts, the dive's depths and the five species it draws (from
`lib/ocean.mjs`, likewise transcribed), the roster contact sheet, one hull portrait per
navy, the logo, and the display font. No source, no design bible, and no internal notes.
Worth re-reading before enabling, because that is the moment the page goes live.

**The roster sheet is public on purpose** — decided, so it does not have to be re-argued
the next time somebody reads this list. The page ships the baked top-down picture and
nothing behind it: the models it was baked from (`docs/concept-art/models/*.glb`) stay in
the repository, and the sheet shows only what a player sees of their own force anyway. The
Asymmetric Fidelity Law ([docs/graphics-standards.md](../../docs/graphics-standards.md))
is about what an *opponent* is shown in a match, and it is not weakened by a fan knowing
what a Bulwark looks like.

**So are the four portraits**, by the owner's decision when they were added. They are the
same approved models, rendered: the page ships four frames, one Cruiser per navy, and not the
other sixteen renders beside them or the scene that made them.

**The render-stack audit is not on the site**, by the owner's decision in #1357. It was
public at their request when it was added, but it is the one page that names source files,
line numbers and frame-budget readings: internal notes by this list's own measure. It ships
in the private cut only, with the three frames it was written around. That keeps it off the
page and no longer out of sight, now that the repository and its workflow artifacts are
public.

Gameplay footage and lore are for later; the page's footer says so, and the sections are
laid out so they can take them.

Related: `docs/ROADMAP.md` · `docs/naming.md` (the logo) · `docs/style-neon-noir.md`
(the palette the page uses) · `.github/workflows/pages.yml`
