# Vendored skills

Fourteen of the skills in `.claude/skills/` were not written here. They are copies
of public Agent Skills, taken from the marketplaces indexed by
[skills.sh](https://skills.sh), and they sit beside this repository's own workflows.
The authoritative authored/vendor split is in `tools/claude-docs/check.mjs`; the
art, unit, material, map, world and game design workflows are authored here, not copies.

## Why they are copied rather than installed

A skill costs context whether or not it fires: every installed skill's
`description` is loaded into every session, unless the skill sets
`disable-model-invocation: true`. Then only a person typing its name can start it,
and its description is never loaded; `grill-me` is the one here. The listing is
also capped, at 1% of the context window, and past the cap Claude Code drops the
least-used skills' descriptions first
([skills docs](https://code.claude.com/docs/en/skills)). The PixiJS collection is
twenty-six skills, and several of its descriptions run to a hundred and fifty
words of trigger keywords. Installing it as a plugin is all-or-nothing — both
`pixijs/pixijs-skills` and `addyosmani/web-quality-skills` declare a single
plugin covering their whole tree — so the only way to take the five that match
this codebase and leave the other twenty-one is to copy them. #1187 dropped the
router, so four remain. `mattpocock/skills` is likewise one plugin, of twenty-seven
skills, and four are copied.

The selection rule was **what the code actually imports**, not what looked
useful. `packages/frontend` imports exactly five names from `pixi.js`
(`Application`, `Container`, `Graphics`, `Text`, `Texture`) and drives the HUD
off `app.ticker`; its three.js side loads GLBs through `GLTFLoader` and merges
geometry through `BufferGeometryUtils`, and the tree's `EffectComposer` chain —
render, bloom and output passes — is the inspect rig, `tools/hull-renders/inspect.html`
(#947); `tools/hull-renders/scene.html` dropped its own for the game's frame in #1015.
The library copies are those surfaces and nothing else. The client's shader
patching, which since #974 includes the glow-after-tone-mapping hook in
`packages/frontend/src/game/modelLighting.ts`, has no vendored skill; its rules
are repo-authored, in the `material-design` skill.

The four workflow copies (#1916) import nothing, so no import can select them. They
were taken for work no skill here covered: finding a bug's cause, cutting agent prose,
and interviewing the owner about a design. Together they cost 59 description words a
session, since `grill-me` loads none.

## What is here

| Skill | Upstream | Commit | Licence |
| --- | --- | --- | --- |
| `pixijs-scene-graphics` | `pixijs/pixijs-skills` | `6aae70d` | MIT |
| `pixijs-scene-text` | `pixijs/pixijs-skills` | `6aae70d` | MIT |
| `pixijs-performance` | `pixijs/pixijs-skills` | `6aae70d` | MIT |
| `pixijs-ticker` | `pixijs/pixijs-skills` | `6aae70d` | MIT |
| `threejs-geometry` | `cloudai-x/threejs-skills` | `0e18186` | MIT |
| `threejs-materials` | `cloudai-x/threejs-skills` | `0e18186` | MIT |
| `threejs-loaders` | `cloudai-x/threejs-skills` | `0e18186` | MIT |
| `threejs-postprocessing` | `cloudai-x/threejs-skills` | `0e18186` | MIT |
| `accessibility` | `addyosmani/web-quality-skills` | `afa8da9` | MIT |
| `colyseus` | `colyseus/skill` | `9e3ce13` | MIT |
| `diagnosing-bugs` | `mattpocock/skills` | `d653911` | MIT |
| `writing-for-agents` | `mattpocock/skills` | `d653911` | MIT |
| `grilling` | `mattpocock/skills` | `d653911` | MIT |
| `grill-me` | `mattpocock/skills` | `d653911` | MIT |

Licence texts are in `.claude/vendor-licenses/`. `cloudai-x/threejs-skills`
ships a `LICENSE` file at `0e18186` (added in `9652c10`), so it replaced the README
quote that stood in for one.

**The three.js copies target r186, and the client runs r187 (#1804).** Upstream
rewrote every skill for r186 on 19 October (#1450) and added a `LICENSE` and three
skills not taken here. The copies waited at `b1c6230` until the client left r169
(#1800), because r186 advice would not have run on it. Each copy now carries a WebGPU
and TSL section, a twentieth to a sixth of it, which a WebGL client cannot use. Their
four descriptions grew from 94 words to 167, which every session now pays.

Why each one earns its context:

- **PixiJS** is official, written against v8, and `pixi.js` is pinned to `^8.2.0`
  — so it will not hand back the v7 `beginFill`/`endFill` idiom that model
  recall reaches for. `EchoRenderer` constructs `Text` at 25 call sites
  (`grep -c 'new Text(' packages/frontend/src/game/EchoRenderer.ts` at
  `8cf4be6`) and draws through `Graphics` throughout, which is what the two scene skills cover.
  `pixijs-performance` is the one that argues for `BitmapText` on per-frame
  labels; that argument has now been measured against this HUD and **does not
  currently apply** — see below.
- **three.js** is plain three, with no react-three-fiber assumptions, and its
  texture samples use the post-r152 colour-space API. Geometry and materials are
  the conn view's own surface — `BufferGeometry`, `InstancedMesh` and the
  standard/basic materials account for most of what it builds — and loaders is how
  hull and environment GLBs reach it. Post-processing serves `tools/hull-renders`
  rather than the client, and imports through `three/addons/postprocessing/`, the
  same path the inspect rig uses. The set does **not** cover `GLTFExporter`, so it
  reaches `tools/hull-models`, where the heaviest three.js authoring in this
  repository happens, only through the primitives `tools/hull-models/kit.mjs`
  builds from.

  The commits up to `0e18186` fixed the drift the `b1c6230` copies had: the `uv2`
  aoMap sample, the per-material `envMapIntensity`, the `GammaCorrectionShader`
  chain end, `FilmPass`'s four arguments, a missing `Nodes.js` and an unexported
  `computeTangents`. Two samples still cut against this repository, and the
  `LOCAL` notes name them: the materials `ShaderMaterial` sample omits
  `<colorspace_fragment>`, and the loaders samples keep only `.texture` from
  `PMREMGenerator`. The hull scripts are the one place the r186 text runs ahead of
  the code. `tools/hull-models` stays on the root's `three@0.169.0` pin (#1805), so
  geometry advice there is read against r169: the skill's `CapsuleGeometry` takes
  `height` and `heightSegments`, which r176 brought, where r169's takes `length`.
  `tools/hull-renders` runs r187, like the client. Where the conn view's tone
  mapping departs from these samples is in `packages/frontend/CLAUDE.md` and the
  `material-design` skill.
- **accessibility** is WCAG 2.2 with two reference files, and `docs/ui-ux.md`
  §11 already calls accessibility "a correctness requirement, not a feature
  tier". The overlap is direct: §11 owes contrast, motion and flash limits, a
  75–200% UI scale and full rebinding, and the skill carries the criteria those
  answer to (1.4.3, 2.3, 2.1, and 2.4.11 focus-not-obscured for the esc menu).
  Its method is an outside-in Lighthouse or axe audit, which this container can
  genuinely run against the dev client through `run-game` — a check the
  react-test-renderer suites cannot perform, because they assert what a doc
  section promises rather than what a browser computes.
- **colyseus** documents 0.18, which is what this repository runs since #962:
  `@colyseus/core` `^0.18.17` and `@colyseus/schema` `^5.0.34` on the server,
  `@colyseus/sdk` `^0.18.4` on the client. It was vendored as a guard while the
  backend sat on 0.15; now it is the reference. Its table of what memory gets
  wrong — the `Room` generic, the `onLeave` close code, the removal of
  `client.id`, `@filter` becoming views — is exactly what pre-0.17 model recall
  writes into a 0.18 room. Its version check reads `colyseus`, which is not
  installed here, and its examples import from it;
  `packages/backend/CLAUDE.md`'s Colyseus notes give the local names, plus the
  decorator flag the skill does not cover.
- **diagnosing-bugs** is the debugging method no skill here had: `run-game` reproduces
  a gameplay bug and `dev-loop` builds toward a target, but nothing said how to find a
  cause. Its first phase is one command that goes red on the bug before any hypothesis,
  and this tree already holds the commands it lists: an Echo scenario in
  `tools/echo-sim/scenarios/` against its committed `.expected.json`, a seeded balance
  run, `run-game`'s headless drive and `git bisect run`. It reads a root `GLOSSARY.md`
  where one exists; this repository's is `docs/glossary.md`, which it does not look
  for. superpowers' `systematic-debugging` was the alternative. It hands off to two
  sibling skills not vendored here, and its description fires on any failing test, so
  it would load on every red gate `steward` meets.
- **writing-for-agents** is the reference for the prose this repository writes about
  itself, which `tools/claude-docs/check.mjs` holds to lengths and paths but not to
  what to cut. It names the cuts: one source of truth per meaning, prose that caches a
  lookup the tree answers, sediment, and sentences the model obeys by default.
  `.claude/skills/writing-for-agents/SKILL-MECHANICS.md` says when a skill should be
  user-invoked. It is a reviewer's vocabulary, not a rule over `CLAUDE.md`; it would
  question the root Commands table, which restates `package.json`.
- **grilling** and **grill-me** are for a design session with the owner at the
  keyboard. `grilling` asks in rounds: every question whose prerequisites are settled,
  numbered, each with a recommended answer, and it sends subagents for facts rather
  than asking for them. It waits for answers by design, so it belongs to an attended
  session, and nothing in `work-issue` loads it. It costs 25 words a session;
  `grill-me` is its `/grill-me` entry point and costs none.

### Why no repo-authored skill is user-invoked (#1921)

The sixteen repo-authored descriptions cost 754 words a session. Twelve of them a
session reaches on its own, sent by another skill, an agent or a `CLAUDE.md`: `dev-loop`
by `work-issue` §5, `verify` by `dev-loop` and by Claude Code itself before a commit,
`art-direction` by `dev-loop`, its five specialists by `art-direction`, `hull-intake` by
`verify` and `hull-designer`, `run-game` by `verify` and `work-issue` §6, `balance-run` by
the root `CLAUDE.md`. `steward` fires on a pull request's events. A flag would cut that
reach. `work-issue` (59 words) stays too: `dev-loop` sends a session to its §7, and `steward`
to its §4, §6 and §7. That leaves `roadmap-sync` (51), `review-pr` (36) and `upkeep`
(39), started by nothing but a person or their Routines, and they cannot take the flag yet.

A session's Skill tool refuses a flagged skill, and its error forbids following the
file "by other means" (probed with `grill-me` on 26 November 2026). The roadmap Routine's
prompt asks the model to invoke the skill, and its fallback, reading the file, is the
route the error forbids. A prompt that opens with `/roadmap-sync` might be expanded
before the model sees it, but that is unverified: `create_session` refuses a prompt
opening with `/`, and the probe Routine was not created. Whether Copilot CLI honours the
flag was not checked either. Flag it once a fired Routine shows `/<name>` expanding, and
rewrite the prompt to open with it in the same change. The flag also stops a plain-words
request to update the roadmap from starting it: only a typed `/roadmap-sync` would.

### The BitmapText argument, measured

This file used to say the HUD "does not yet use" `BitmapText`, which was true and
misleading: it implied a gap. The premise under the skill's argument is a label
re-assigned *every frame*, and `EchoRenderer` does look like that from the outside —
`drawHud` runs on the frame cadence by design (#432: contact freshness fades
continuously and the scope sweep animates by rule) and re-assigns nearly every label
as it goes.

What it costs is another question, and it is counted rather than assumed in
`rendererSmoke.test.ts`. `styleKey` is `text:style:resolution`, and `CanvasTextPipe`
regenerates the glyph canvas and re-uploads the texture exactly when it changes, so
transitions of that key are the cost the skill is talking about:

| Over 600 frames (10 s), 39 live `Text` objects | Rasterisations |
| --- | --- |
| A still match | **0** |
| A live one, fresh Echo pass every 12th frame, SIG and nodules moving | **154** (~15/s) |
| What a genuinely per-frame HUD would pay | 23,400 |

So about **0.7%** of the premise, and the churn is five labels — `sigLabel`,
`resourceLabel`, `bandLabel`, `loudLabel` at the Echo cadence, and `clockLabel` once a
second. The reason is that pixi.js 8.19 already does what the skill asks of canvas
`Text` as its fallback ("only update when the value actually changes"), without being
asked: `AbstractText`'s `set text` returns early on an equal string and `TextStyle`'s
`set fill` on an equal value. Glyph measurement is cached the same way, and that matters
as much — laying out the top strip reads `.width` thirteen times a frame across ten
labels, 7,800 reads over the same run, and they cost **62** `measureText` calls in
total.

Converting the five would trade ~15 canvas rasterisations a second for a glyph atlas,
on the most-read text in the game, and every one of those labels is inside the
screenshot gates in `docs/graphics-standards.md`. That is a real visual risk against a
benefit this container cannot measure — it has no GPU, and the upload is the half that
would matter. So it is not done, and the reason is written down rather than rediscovered.

**What would change the answer.** A label stamped with something that genuinely differs
every frame — a clock in milliseconds, a frame counter, a continuously interpolated
readout — puts the HUD back on the skill's premise, and `BitmapText` becomes the right
answer for that label. The budget in `rendererSmoke.test.ts` fails the moment that
happens, so the decision is re-opened by a red test rather than by anyone remembering
this paragraph. The other trigger was #286's reading on the Termux floor, where a texture
upload is priced very differently from a desktop GPU; it retired with the phone (#1132).

### A skill-eval probe on `pixijs-scene-text` (#724)

`#724` ("the top strip's readouts never say what they are") is directly in
`pixijs-scene-text`'s area. It landed in #737 with new readout content, a renderer→shell
bridge (`onReadouts`) and dedicated frontend content tests.

The probe is `.claude/skill-eval/724-text/` and was scored against the historical range
`94248a13..e59d28e`:

```bash
node .claude/skill-eval/score.mjs --experiment 724-text --selftest
node .claude/skill-eval/score.mjs --experiment 724-text --range 94248a13..e59d28e
```

Result: **0 blocking, 0 tell, 5 clean of 5.** The issue was completed without introducing
`BitmapText`, `SplitText`, `HTMLText` or `new TextStyle(...)` in added lines, while all
three criteria traps passed (renderer callback plus the two added files).

**Decision:** keep `pixijs-scene-text` for now. One clean probe says this issue did not
need that API surface, but it does not yet show redundancy across repeated text tasks.

### A skill-eval probe on `pixijs-scene-graphics` (#1086, #1187)

`#1086` (the scope's sweep drew past the minimap) is the newest change in reach that drew
through `Graphics` from scratch: `scopeSweep.ts` cuts the sweep, its trail and the range
rings to the scope's square. The probe is `.claude/skill-eval/1086-graphics/`, scored
against the landed range `164f2f9..4a97c96`:

```bash
node .claude/skill-eval/score.mjs --experiment 1086-graphics --selftest
node .claude/skill-eval/score.mjs --experiment 1086-graphics --range 164f2f9..4a97c96
```

Result: **0 blocking, 0 tell, 8 clean of 8.** No v7 idiom (`beginFill`, `drawRect`,
`lineStyle`, `beginHole`, `GraphicsGeometry`), no stencil mask, and both criteria met.

**The session that wrote it never loaded a PixiJS skill.** Its transcript, read for #1187
(519 assistant events), invokes `work-issue` and `dev-loop` and nothing else, reads no file
under `.claude/skills/pixijs*`, and fetches no PixiJS docs. It checked its one Pixi claim,
that a mask would cost the HUD stencil passes, against `pixi.js` in `node_modules`. So
unlike #724's probe this one is an unguarded arm, and it came back clean. The tree agrees:
`grep -rnE '\.(beginFill|endFill|lineStyle|drawRect|drawCircle)\(' packages/frontend/src`
finds nothing at `2598de0`, against about 200 v8 shape calls to copy from.

What the skill still guards is narrower than its labels. `pixi.js` 8.19 keeps `beginFill`,
`endFill`, `drawRect` and `lineStyle` as `@deprecated` shims, and no ESLint rule here
reads the tag, so a v7 call passes type-check, lint and every gate and runs with a console
warning. `beginHole` and `GraphicsGeometry` are gone, and type-check catches those.

One of its rules runs against this client on purpose. It calls clearing and redrawing a
`Graphics` every frame a [HIGH] mistake, and `drawHud` does exactly that, on the frame
cadence #432 chose. Nobody has measured what it costs, and nothing should change on the
skill's say-so.

**Decision:** keep `pixijs-scene-graphics`, for the deprecated shims no gate sees. One
clean unguarded arm is evidence against it, not yet proof; a second Graphics task that also
never loads it would make dropping it the honest call.

### Dropping the `pixijs` router (#1187)

The router was the costliest description here, 105 words in every session, and it told a
session to load it "first for ANY PixiJS v8 task". #1086 was such a task and it did not
fire. What it routed to:

- **Four skills that carry their own descriptions**, so a session can select each directly.
- **Twenty-one that are not on disk**, which its `LOCAL NOTE` told the reader to skip.
- **The `llms.txt` fallback** at `pixijs.download`, its one unique asset. A cloud session
  cannot reach it: on 8 October the agent proxy refused the host with a 403 and WebFetch
  could not resolve it. On the owner's machine a personal install wins over a project copy
  (Rules, below), so the project copy never served there.

So it was deleted. The four sub-skills keep their `pixijs-skills` licence, and none names
the router. Their "Related skills" lines point at absent skills, as they always did; only
the router's note said so, and a session that loaded a sub-skill directly never read it.

### A skill-eval probe on `diagnosing-bugs` (#1919)

The probe is `.claude/skill-eval/1828-diagnosing/`. It replays #1828, preflight passing a
dependency resolved outside its range, from `1388ce41`, before the skill was vendored. The
landed #1830 is the skill-absent arm; arm A grafted the skill onto that base:

```bash
node .claude/skill-eval/score.mjs --experiment 1828-diagnosing --selftest
node .claude/skill-eval/score.mjs --experiment 1828-diagnosing --range 1388ce41..29fd0f29
```

Both arms: **0 blocking, 0 tell, 6 clean of 6.** Each landed a regression test and a
dependency-free range check, and neither left a `[DEBUG-` probe.

**Arm A never loaded the skill.** It ran as a subagent with `main`'s skill listing, which
names `diagnosing-bugs`, and a bug report for a task, and made no `Skill` call. It wrote
the fix before it ran the repro, and never watched its test fail. #1830's body reports the
repro run before and after its fix; nothing records its test written first. The
skill-eval README has the run and its caveats.

**Decision:** keep `diagnosing-bugs`, as #1086 kept `pixijs-scene-graphics` after one
arm that never loaded it. Its description costs about 20 words a session. A second bug
task whose session has it listed and never loads it makes dropping it the honest call.
That task should hand over a symptom alone: #1828's report named the faulty file.

## Rules

- **Do not edit a vendored skill.** Four exceptions exist, each marked `LOCAL`
  in place. The `accessibility` skill has one reference row repointed at its
  upstream sibling `web-quality-audit`, which is not vendored here. Since #974,
  `threejs-postprocessing`, `threejs-loaders` and `threejs-materials` each open
  with a `LOCAL NOTE` on where this repository departs from their samples: a
  composer or a half-float output buffer moves tone mapping, an environment
  belongs to the view that bakes it, and a lamp's emission goes after the curve.
  Each points at the `material-design` skill. #1804 checked each against r187.
- **A personal copy wins.** Claude Code prefers a personal skill
  (`~/.claude/skills/`) to a project skill of the same name, and `skillOverrides`
  matches names only, so it cannot choose between them. On a machine that also
  installed these marketplaces personally, as the owner's has, the upstream text
  loads and the `LOCAL` edits here do not. Rules this repository needs live in a
  repo-authored skill or a `CLAUDE.md`; a `LOCAL` block only points there and
  names no repository path beyond this file, because `tools/claude-docs/check.mjs`
  checks nothing inside a vendored skill.
- **Do not link them from `docs/`.** Link checking on `docs/` is blocking in CI,
  and these files live outside it.
- To re-sync one, clone the upstream at a newer commit, copy the skill directory
  over, re-apply its `LOCAL` edit if it has one, and update the table above:

```bash
git clone --depth 1 https://github.com/pixijs/pixijs-skills /tmp/pixijs-skills
cp -r /tmp/pixijs-skills/skills/pixijs-ticker .claude/skills/
```

## Considered and rejected

Recorded so the next search does not repeat this one.

- **Audio.** Nothing on the marketplaces is ahead of `packages/frontend/src/audio`
  and `tools/audio-meter`. The one Web Audio skill is written for its author's
  own assistant project, and the engine-neutral game-audio skill teaches bus
  layout, ducking and adaptive music, all of which the mix already implements
  and measures.
- **Balance.** Several game-balance skills exist. The freeze in `CLAUDE.md`
  makes them precisely the wrong thing to add.
- **The accessibility skill's siblings.** SEO and Core Web Vitals are about
  public pages ranking and loading; this is a game client behind a lobby.
- **Game-dev bundles** are Unity, Godot or Roblox shaped, and **code review,
  monorepo and vitest** skills duplicate what is already here. The backend suite
  runs on `node:test`, not vitest.
- **`threejs-lighting`** (`cloudai-x/threejs-skills`), checked for #974 at
  `f3a21972` against `b1c6230`, and again for #1450 at `16c77f45` against
  `0e18186`. The client still builds one `AmbientLight`, two `DirectionalLight`s and
  one `PMREMGenerator`, plus a `PointLight` in the development-only Dream Loop
  study, and `grep -rE 'castShadow|receiveShadow|shadowMap' packages/frontend/src`
  still finds nothing, because the shared rig adds no shadows. The rest — shadows,
  hemisphere and point lights — belongs to the two `tools/hull-renders` rigs, which
  are not a gate. The r186 rewrite's IBL recipe still keeps only `.texture` from
  `fromScene`, dropping the render target that
  `packages/frontend/src/game/modelLighting.ts` keeps and disposes, and its
  corrections name `HDRLoader` and a core `Timer`, which `three@0.169.0` did not
  ship and r187 does (#1804). Revisit if a production shadow map or a new runtime
  light type lands.
- **`threejs-shaders`** (same upstream and checks). It passes the import half by
  more than it did: at `16c77f45` the client builds ten `ShaderMaterial`s outside
  the Dream Loop study, patches built-in materials through `onBeforeCompile` at nine
  sites and rewrites three's global fog chunks in
  `packages/frontend/src/game/water.ts`. At `b1c6230` it failed the half that earns
  context, with no `customProgramCacheKey`, an `output_fragment` chunk and WebGL1
  extension flags. The r186 rewrite fixes all three. What is left is narrower: its
  extension example still assigns `onBeforeCompile` over any earlier patch, the rule
  `material-design` and `packages/frontend/test/modelLighting.test.ts` hold, and a
  fifth of it is WebGPU and TSL, which a WebGL client cannot use. The client
  reached r187 in #1800, which was the second revisit trigger; both objections
  hold at any version, so #1804 left it out. Revisit with a `.claude/skill-eval/`
  probe on a shader-patch issue.
- **The six collections #1916 searched**, 209 skills, from which the four
  `mattpocock/skills` copies above were taken:
  - `cloudflare/skills` (24) covers Cloudflare's own products, and nothing here runs on them:
    the playtest goes to one VPS (`.github/workflows/deploy.yml`), the roadmap to Pages.
  - `Dimillian/Skills` (16): nine are Swift, iOS or macOS. Its review skills repeat the
    built-in `/code-review` and `/simplify`, and `bug-hunt-swarm` sends up to four
    subagents after one bug.
  - `obra/superpowers` (15) is a second loop. `brainstorming` runs before any creative
    work and asks one question at a time, which stalls an unattended firing; its plan,
    execute and review skills repeat `dev-loop`, `loop-critic` and `steward`.
  - `mattpocock/skills`' other 35: `tdd` has the user confirm test seams before any
    test, `pr` brings its own body template, `domain-modeling` starts a root
    `GLOSSARY.md` and an ADR folder beside `docs/glossary.md`, and the tracker skills
    bring labels that `.github/labels.yml`, being exhaustive, would delete.
  - `anthropics/skills` (20): a cloud session already loads the useful ones, namespaced,
    as the `anthropic-skills` plugin. `frontend-design` makes the calls
    `docs/art-direction.md` makes, and `webapp-testing` is a generic `run-game`.
  - `tech-leads-club/agent-skills` (95) is mostly sales, other clouds, Nx, Rails and
    Shopify. `harness-eval`'s scripted track is what `tools/claude-docs/check.mjs`
    does, and its judged tracks are what `.claude/skill-eval/` does per skill. Its
    `accessibility` is an older copy of the one above, at WCAG 2.1.
    `security-threat-model` is worth one run from a clone before the playtest deploy
    is switched on, not 61 words in every session.
