# tools/CLAUDE.md

What each harness and gate under `tools/` is, and why it is shaped the way it is: the index
below is the only one. It loads for a session working here; the root `CLAUDE.md` keeps the
`npm run gates` sequence that runs the blocking ones.

Not all of it is a gate: a portrait and a level are judgements a number informs rather
than settles, and `hull-renders` and `audio-meter` say so in their own lines.

```text
tools/hull-models  Model GLBs authored as three.js scenes: kit.mjs (buildability),
                   factions/*.mjs (one navy's shape language), hulls/*.mjs (one hull),
                   structures/*.mjs (one structure kind in one navy), and for the
                   environment props seabed.mjs (the ground's shape language, since a prop
                   belongs to no navy) and props/*.mjs (one env-*.glb each, #869). Not an
                   npm workspace; run a script directly and it writes into
                   docs/concept-art/models/, which then goes through hull-intake like any
                   other export. check.mjs rebuilds every script in scratch and fails on any
                   drift from the committed GLB, a material's values and a part's normals
                   included (#911), on a name finishes.mjs finds at two values in one navy,
                   on a file neither an env- prop nor named -<navy>.glb (#888), and on a
                   closed part that faces in (glb.mjs windingFault, #2187); CI runs it in
                   the models job. It reads uv1 and the occlusion map a script bakes
                   (#1002), UV0 and the trim tag one lays (trim.mjs, #1005; coats.mjs, #2296),
                   each navy's sheet (sheets.mjs) and each navy material's High surface
                   (surface.mjs, surfaces.mjs, #1811). diff.mjs says what check.mjs cannot,
                   what a port changed about a shape, from the pre-port binary in git
                   history, since after a port the committed file is the script's own.
                   parts.mjs reads a file the way a script is written — each node's
                   transform, which primitive its buffer is, which nodes share one — and is
                   what a port transcribes from. Port is -z: the bow is on +X and Y is up,
                   so +z is starboard (kit.mjs `bothSides`, #642). facets.mjs runs every
                   script and reads each round part's facets off the live scene, since a
                   GLB cannot say whether twelve sides were a circle or a prism, and each
                   model's panel edge from above; it judges both against the navy's
                   `facets` and `panels` tables, advisory and not a gate (#919), held by
                   test/facets.test.mjs. plans.mjs reads all 74 hull maps' alpha against
                   docs/factions.md's silhouette law, the keel off the GLB's box since the
                   bake centres a map off it; advisory, held by test/plans.test.mjs (#2025).
                   contacts.mjs lists every pair of parts that meet or sit within --near
                   (1 mm, #1370), both ways round and inside only a closed part (#1373),
                   and every part under y 0. A contact is a question, mount or clip, so
                   advisory too (#947, #953). coplanar.mjs lists two finishes in one plane, which
                   flicker, and what the camera sees of it (#2251). blender/ is #1802's spike.
tools/hull-maps    The committed outputs of the approved models: build.mjs bakes
                   the sprite maps (Chromium), all 106 or the slugs named (#1055),
                   then outlines.mjs writes hullOutlines.generated.ts (no browser)
                   and sheet.mjs the site's roster sheet in the game's own sprite
                   code; a roadmap test fails on a map the sheet predates.
                   models.mjs is the one table build and outlines read.
tools/hull-renders The same models photographed rather than measured: render.mjs drives
                   Chromium/three.js to write one beauty frame per hull into
                   docs/concept-art/renders/, in the water its navy lives in, under the
                   neon-noir rig. shots.mjs is the table of which hull in whose biome.
                   inspect.mjs is the other rig: any model on a lit table — authored
                   materials, a neutral key, fill and rim, a floor for contact shadows —
                   beside the same file at a git revision (--before), from cameras that do
                   not move between the two. The noir rig hides geometry by design, so a
                   shape change is shown here (#947). It floors the sheet under the lowest
                   part, not at the y 0 where the conn view stands a structure (#955), so
                   an anchor that sinks into the seabed in the game rests on the table
                   here. scene.html draws the game's frame: the curve per material, glow
                   after it, lamp core and lamp halo, from the frontend through frame.mjs
                   (#1015). Both pages, and hull-intake's, put a navy's trim sheet on the materials
                   tagged for it, by the client's code (trimSheets.mjs, bundle.mjs); --surface
                   adds a column in a navy's High surface (#1811). Its page tone-maps lamps
                   too: take glow from scene.html or run-game. No workspace or gate — a picture is a
                   presentation artifact, and a model is still approved by hull-intake and
                   check.mjs, which measure.
tools/steam-capsules The Steam store and library art (#1651): render.mjs draws the title
                   screen's logo, MouthMark.tsx and the index.css tokens, over a text-free
                   background per Steam size into a gitignored out/. Not a workspace or a
                   gate, for hull-renders' reason; npm run build:shared first.
tools/render-stack #974's audit and camera pairs, kept runnable rather than quoted; not an npm
                   workspace and not a gate. audit.mjs recounts the ranked audit's figures off
                   the committed GLBs: raw and gzip bytes (a library sum, not a download), UV0
                   and uvAlike's zeros, materials with an AO map or a trim sheet. bevels.mjs
                   runs the scripts and sums kit.mjs `census` by navy — parts by primitive,
                   plates bevelled — since no GLB can say if a rim is a chamfer (#1002).
                   capture.mjs, a run-game --steps module: four held cameras with the HUD on,
                   gate 6's call and triangle limits asserted on a Low frame, GPU time required
                   on a GPU, refused on a software rasteriser (#1001), HALO=on|off (the
                   setting if unset), and readings.json beside the frames; the run-game skill
                   has the recipe. fog.mjs reads fully fogged seabed against the backdrop
                   (#1016) and the edge left where the two grade different depths (#1023),
                   lamps.mjs own hulls quiet and loud (gate 3), and halo.mjs what a lamp halo
                   would work with: near-black share, lamp sizes and light against SIG, a
                   ping's flash. route-cost.mjs times each halo route's own passes on a
                   stand-in scene, halo-cost.mjs the built halo queued as gate 6 reads it, and
                   halo-frames.mjs its frames against the SPEC's must-shows (#1001).
                   split-cost.mjs and split-frames.mjs do the same for the chromatic split:
                   its cost, and its pixels recomputed (#1003). framediff.mjs is dev-loop's
                   pair, floor and edge reader (#1952), tested by npm run test:render-stack.
tools/audio-meter  What the mix measures, rather than what it was meant to.
                   meter.mjs boots the production AudioEngine on an offline
                   context in Chromium and ticks it as it renders (probe.mjs, a
                   script a case), then reads the samples in Node: loudness.mjs
                   is ITU-R BS.1770-4 integrated LUFS, the loudest 400 ms and true
                   peak, spectrum.mjs the band split, decay.mjs a tail's length
                   (#2239). A case leaves up one bus, to say which layer made the mix
                   hot (#663), or the two of one act, or all; --profile adds §11's speaker profile,
                   --rate 96000 a faster device (#2261). The engine and not voices of
                   its own, which measured a mix nobody heard (#2229). Not a workspace
                   or a gate: it needs a browser, and a level is a judgement.
tools/invariants   check.mjs reads docs/invariants.md's table and asserts that
                   every holder it names still resolves — the file is there and
                   the quoted test name is still in it, matched against the file
                   with its comments stripped, because the long explanation above
                   a test is exactly the text that survives a rename and would
                   keep the gate green on a holder that is gone. Liveness, not
                   correctness; see "Invariants live in exactly one place too" in
                   the root CLAUDE.md. Runs in npm run gates and in CI's checks job.
tools/claude-docs  markdownlint, a relative-link check, and a path check over
                   the prose this repository wrote about itself: the markdown
                   under .claude/, which was outside every glob in CI until
                   #748 and had already drifted, and since #795 the root
                   CLAUDE.md, CONTRIBUTING.md and
                   .github/copilot-instructions.md, which were outside all three
                   doc gates, joined by REVIEW.md in #2198. The root four are
                   listed by a pathspec that also catches a nested CLAUDE.md, so
                   the three files #791 split out arrived gated too. check.mjs also decides the scope, and
                   decides it closed: a skill in neither of its two lists fails,
                   a listed skill that is gone fails, and a
                   tracked document that is neither linted nor vendored fails —
                   so nothing new is ungated by being unnoticed. The vendored
                   skills stay out as upstream copies, and check.mjs's list of
                   them is asserted against VENDORED-SKILLS.md's own table, so
                   the two cannot drift. lib/paths.mjs is the path check: a
                   backticked span under packages/, tools/, docs/, .claude/ or
                   .github/ must resolve against git or be the one declared
                   build output, a glob must match something, and an exemption
                   nothing names any more fails — what a link checker cannot
                   see, since prose names a file more often than it links one.
                   lib/length.mjs holds every CLAUDE.md under 200 lines (#899), each authored
                   skill description within 60 words (#1186), as a session loads those unasked,
                   the loop's four rule files within one total (#2294), and each labels.yml
                   description within GitHub's 100 characters (#1654); lib/agents.mjs fails an
                   agent pinned to a model no one can spawn. Configs are
                   .claude/.markdownlint.json, which extends the root one and
                   turns MD018 off because those files open paragraphs with
                   issue numbers — the root four neither need that nor get it —
                   and .claude/.markdown-link-check.json, which checks relative
                   links only, because a link between two of these files is
                   the one that goes stale unread. Runs in npm run gates and CI's docs
                   job. drift.mjs is no gate: it ranks for /upkeep the documents nobody
                   touched while their code moved. The suite is npm run test:claude-docs.
tools/prose-budget How long a GitHub body is, in the words a person reads —
                   markdown scaffolding, template prompts, fenced evidence and
                   the attribution footer are not reading and do not count.
                   lib/count.mjs is the counter and holds the budgets,
                   words and the PR body's sentences per section (Problem,
                   each option, Solution: three each). check.mjs is the CLI
                   the PR body workflow runs, advisory there and --strict
                   locally. Tested under npm test.
tools/automerge-guard lib/rules.mjs is steward §9's list; check.mjs fails a match (#1722).
tools/roadmap      docs/ROADMAP.md rendered against live GitHub issue state, for
                   GitHub Pages, and beside it lib/renderStack.mjs's page: #974's
                   dated render-stack audit, each upgrade tagged with live state.
                   build.mjs parses the doc rather than copying it, so the doc
                   owns the phases and GitHub owns whether each issue is open:
                   adding a row to a phase table is how you add an item.
                   Dependency-free, so the site cannot fail to build on
                   node_modules; without a token every state reads "unknown".
                   Two cuts from one read (#1357): --public, the default, is
                   all Pages may show, with no issue link, title or count and
                   no audit; --private is everything, --single-file makes it
                   the one page a claude.ai artifact holds, and --drift writes
                   the issues no row places as JSON, for roadmap-sync (#n alone from outside). Suite:
                   npm run test:roadmap. pages.yml publishes it, not ci.yml.
tools/balance      Headless matches, telemetry, and a verdict against every
                   guard-rail the design bible names. run.mjs is a launcher only:
                   the harness is packages/backend/src/balance/, because it
                   imports Match and AiSeat and those are backend TypeScript with
                   real .ts import extensions. baselines/ holds the committed
                   readings, each stamped with the command that produced it. Read
                   the freeze in the root CLAUDE.md before running it: the harness
                   is not frozen, tuning a number against it is.
tools/echo-sim     Standalone CommonJS harness for deterministic Echo scenarios.
                   Not an npm workspace; run it directly:
                   node tools/echo-sim/sim.js [tools/echo-sim/scenarios/<name>.json]
                   Tests can also require('./lib') for detect/runScenario.
tools/lib          spawn.mjs, the one way a gate or a hull tool's npm install is
                   spawned, carrying the Windows reasoning: npm and npx are .cmd
                   batch files there, and since the CVE-2024-27980 fix spawning
                   one without a shell returns status: null with error set rather
                   than throwing, which made every gate FAIL in 0.0s printing
                   nothing. preflight.mjs is preflight-deps' dependency check (#1828).
tools/ci-time      read.mjs prints what main's CI runs took, median, 90th percentile and
                   by job, against the one target in lib/reading.mjs; --check fails past
                   it. Not a gate: it needs a token. Suite: npm run test:ci-time.
tools/*.mjs        gates.mjs is every blocking gate in one pass — see the root CLAUDE.md's
                   Commands section. preflight-deps.mjs is the install check that dev, build
                   and test run first, so a stale node_modules fails at the front door, not ten
                   seconds into Vite (#301); plain Node, since it runs before an install.
```

Related: `CLAUDE.md` (the root file — the gate list and CI jobs) ·
`CONTRIBUTING.md` (which gates block a merge) ·
`.github/workflows/ci.yml` (the jobs each gate runs in)
