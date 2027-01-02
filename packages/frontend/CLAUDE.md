# packages/frontend/CLAUDE.md

What is true only inside the client. It loads for a session working here; the root
`CLAUDE.md` keeps what binds two or more packages — the wire, the per-package import
extensions, where constants live, and the rule that this side draws only what the server
has already resolved.

The shape of the package: a React shell over a two-canvas renderer — the three.js conn
view (the world) under a transparent PixiJS HUD, on one shared camera
(`EchoRenderer.setConn`). A terminal, not a simulation.

**One build runs the room too** (#2515, `docs/tech-stack.md`, "Solo play with no server"): `npm run
build:solo`, where `GameClient` opens `soloClient.ts` and the server's own room runs in a worker. It
is as thin a terminal to that one. A sentence on screen that is true only with a server behind the
page asks `soloPage()` (`src/net/soloPage.ts`) first.

The conn view lights its models with the
shared `MODEL_LIGHTING` rig and a static PMREM water environment, baked once per mounted
view, and tone-maps each material with ACES as it draws to the canvas (#974). Emission is
added back after the curve (`packages/frontend/src/game/modelLighting.ts`), held at white
along its hue by gate 3's lamp core (#1021), and unlit layers stay off it. A composer
undoes both: behind a `RenderPass` that feeds later passes no material tone-maps itself,
and `OutputPass` maps glow and unlit layers with the rest. So a full-screen pass is
specified in `docs/art-direction.md` before it is built, and the `material-design` skill
has the three.js rules. Two are built after the canvas pass, with no composer:
the lamp halo (`lampHaloPass.ts`), then the chromatic split (`chromaticSplit.ts`, #1003).
Each copy binds `READ_FRAMEBUFFER` with raw GL and rebinds `FRAMEBUFFER` after, since
three's cache never tracks READ, and each pass runs with `autoClear` off, restored after;
the halo's also clear with alpha 0. The halo skips what a lamp marked in the canvas stencil,
so an opaque lamp draws last of the opaque (`LAMP_ORDER`), and a flat sprite, which hides a
lamp and blends, takes back the marks it covers (`coverLamps`, #2321). The
split's copy is the encoded canvas, so its draw writes texels back without
`<colorspace_fragment>`. The view counts the frame whole:
`renderer.info.autoReset` is off and reset once a frame.

There is one graphics standard since 30 December 2026 (`docs/graphics-standards.md` gate 6), and
its name is High: no setting, and no plainer frame behind it. A display that cannot draw it is
refused at `mount` (`HighFrame.refusal`), as one with no WebGL is. A context lost in a match is asked
again as it comes back (`onRestored`), and a refusal there keeps the seat for a reload (`NoLight.tsx`):
nothing under that notice hears a key. `highFrame.ts` draws the scene as
two layers (`docs/art-direction.md`, "Two layers, two laws"): the world layer into a linear
half-float target, one composite to the canvas that adds the water's light, runs the
curve and lays the world's depth, then everything else on the canvas. An object is the world
pass's by its three layer (`WORLD_LAYER`); a material
drawn there outputs scene-referred light, and the fog chunk's half behind a negative `fogColor.r`
only attenuates (`water.ts`). Alpha holds what the swim spared, and a hair under zero is open
water, which the wall under a map's edge draws as (#2374, `openWaterSurface`), so a draw that only
adds light there leaves alpha alone. A mark, a
lamp or the survey ink never moves into the world pass. A mark stands bare on the lit world
(#1801, D2): nothing holds the world's light under one, and no pass knows where a mark is.
An own hull's ground shadow is a mark too, the hull's own plan multiplied on
the canvas (`groundShadows.ts`, #2216); a contact's and a shot's is `depthCues.ts`'s disc.

**The campaign board's chart is the one unlit view** (`docs/world-map.md` §7.6): a placed view with
no session's ground on it (`PerspectiveView.charting`), one pass straight to the canvas, on
`CHART_GRAPHICS`' counts. Its props wear plain templates (`EnvironmentLayer`'s `chart`), its
chimneys breathe steam (`ventPlume.ts`), and its water is the fog chunk's other half and the
backdrop. A session's ground turns the light on and its leaving turns it off, in one frame.

An own model's cladding is the world pass's (#1814), on a template of its own
(`rosterModels.ts` `own`); a contact wears the plain one, whole on the canvas (limit 2). The
cladding takes the Lid's glow and
the pools beside the rig (`hullLight.ts`), each of the map's own sources from where it stands
(#2216, a list a plan cell in `worldLights.ts`), and wears its navy's surface (#1811,
`navySurface.ts`) and a line along its creases (`groundEdge.ts`), ground on the Knights' alloy
(#2255) and worn on the Consortium's plate (#2296), a yard's laid larger where its navy says so
(#2258, `navyYardSize`). Its lamps stay
in the tactical pass. The Consortium's four finishes are mixed at load from its
sheet of coats, a texture a finish and a palette (#2296, `coats.ts`, `trimSheets.ts`), and the paint
in them dims with the hull's lamps, by the factor they already take (#2309, `modelLighting.ts`).
Each loud own hull throws a searchlight (#1836, `searchlights.ts`): one set of uniforms
for the page, read by the lit ground, the cladding and the scatter pass's cones, with
the ground's shadow read from its heights rather than rendered. Before the world pass each beam's
lamp draws own cladding (`rosterBatches.ts`) and the solid stands in reach (`StandCasters.aim`)
into a distance-and-id tile (#1927, #1928, `searchlightCast.ts`). Gate 8 licenses this one
camera to a light. Every reader asks its tile; an instance knows its own id, so no model shadows
itself, save a hull in its own beam (#2185). A hull throws one beam, its bow lamp's (#2186, `hullLamps`), six a frame;
a Harvester's is a work light at its bow, at the floor below (#2197). The mast and flood lamps #1845 added are kept
and not thrown. A beam starts at a lit part its model draws (#2177,
`hullLampSeats.ts`), or is not thrown, and its thrower takes and shadows it past the lamp's housing. The fine snow inside a beam
is lit by the same uniforms (#1855, `beamMotes.ts`): one instanced cloud of the world
pass over a lattice fixed in the world, and never the canvas's snow. The crater's decorative
bodies, which a skirmish map's places hold too (#2367, `mapLife.ts`, from published map
data alone), draw from a template of their own (#1837, `lifeLight.ts`), in the light a hull takes,
and its fry carry a point of their own in the world pass (`lifeGlow.ts`), as each
photophore seat of a deep fish does (#1857). A drifting
jelly is a lantern and no lit body (`jellyLight.ts`): its file drawn as a membrane
that adds its light, blended and still the world pass's, over beads of light hung from
its lip. The far bloom over the crater's bowl is 120 more of that jelly (#1859), the last
slots of the crater's list on the fixture's one elliptical loop: no draw of its own, and a
softer wave of light, told to the membrane by where the river starts in its instances.
A comb jelly is the deep body, under 400 m (#1858, `combLight.ts`): a fainter membrane in
a second token, `comb-light`, whose eight comb rows its file marks are the light, as
ridges and as points hung along them in a cloud of their own, one more draw.
The manta is a lit body with three things more (#1867, `mantaWing.ts`): its skin is
smoothed across its belly and back, its wings stroke in the vertex program, and a face
that looks down takes the Lid's glow through the body by its thickness there. A
chimney's breath is matter in the world pass (#1853, `ventSmoke.ts`), lit by the vent, the Lid and
the beams, one plume
a stack. The dust of Sorrowgate's fall is lit matter too (#2429, `fallDust.ts`), drawn into
the scatter pass, and the arch comes down in its own stones (#2435, `archFall.ts`). For those
5 s the drawn ground is behind the ground (`risingRock.ts`): what is drawn on it stands at
`drawnYAt`, a shadow lies on its `drawnY`, and what is told reads `seabedDepthAt` or the grid.
An own mine or charge going off (#2512, `ownBlast.ts`) lights the frame by a second
program of the composite, drawn only while a blast does (`blastLight.ts`), and its
silt, milk and bubbles are a draw each for any number of blasts (`blastMatter.ts`).
A resonance storm (#2643, `storms.ts`) is a third, which has the blast's in it (`stormLight.ts`),
with its bank a half-size pass of its own (`stormBank.ts`) and its bolts and debris in the world
pass (`stormBodies.ts`). Where the driver links off the frame, its programs are asked for once a
snapshot lists one. What it draws comes of its public clock, its id and the map alone
(`stormTime.ts`), so it is one storm for every player. A white flash of a blast's or of a great
strike asks the view's one ledger (`blastTime.ts` `WhiteFlashes`). What of a storm does not ask is
held small on the page; a blast's front, and the glow a refused one keeps, are not yet (#2678).
The lit ground's silt is relief (#2227, #2247, `seabedDetail.ts`): a few long
ridges over a low swell of dunes, and on a Thermal Vein's floor the cracks between plates
of basalt, all hollows, with the grain alone painted. Past the survey knee the crater's floors also
lose light to the water over them
(#1891, `water.ts` `waterColumnDensity`, on the fog sign's green), the lit bake's alpha
holds the glow its walls hide (`lidShade.ts`), and the ink overlay fades by the same
column. A lost own hull goes dark over two seconds (#2259, `hullWreck.ts`).
The crater's ground also runs on past the map's edge (`outerGround.ts`): one more
lit draw of the world pass, the edge's own ground read on, with no cell under it. A placed
mission's stands in a lit ring (`litApron.ts`, #2369).

A world-light family's token is the active palette's (`palette.ts` `WORLD_LIGHT`, #1854),
in a match and on the chart, and nothing copies one into a constant. The ember cloud reads it on its
5 Hz bucket, the steam and the smoke on a tick, and the view stands a match's pools again when
the palette changes. A prop's file holds the standard token, so the layer lays the palette's
on its licensed emissive as it stands and again on that change (`environmentLayer.ts`
`wearWorldLight`).

## Tests run under a Vite shim

Two Vite idioms are build-time transforms, not runtime APIs: `import url from
'./thing.png'` and `import.meta.glob(...)`. Node has neither, so `packages/frontend`'s
test script passes loader hooks (`packages/frontend/test/support/viteAssets.mjs`) alongside
tsx. A hand-rolled `node --test` reaching `EchoRenderer` or `PerspectiveView` needs them,
or the import throws first.

Four rules hold over every test in `packages/frontend/test/`:

- **Boot the real class.** A test of a stub tests the stub.
- **Stub only what the runner genuinely lacks**, and model it rather than swallow it
  (`packages/frontend/test/support/`).
- **Assert counted work, never a stopwatch.** `AUDIO_BUDGET_MS` is wall clock; nodes
  built per tick is the assertion.
- **Assert what a doc section promises, never what the JSX says.** A test mirroring
  markup is a change detector; screenshots cover how it looks.

Why there is no jsdom is at the foot of `packages/frontend/test/support/screen.ts`.

Seven production seams exist for these and have no other caller: an optional `Application`
on `EchoRenderer`, renderer/environment factories on `PerspectiveView.mount`, `Client` on `GameClient`,
`harness` on `GameCanvas` (and on `App`, which hands it down) — which *constructs* the other
three, so a GPU-less boot without it stops at `mount()` — `devices` on `WorldBackdrop`, the same
factories for the board's world, `listRooms` on `BrowseScreen`, and `open` on `SoloClient`. All
default to the real thing; none is a feature.

## The HUD wears its navy

In a match the HUD is one glass tinted for the seat's navy (`docs/ui-ux.md` §12.5, #2182).
Every menu is the same glass: the seat's over a match, and `PORT_DRESS`, no navy's, in the port
and the ready room (`DressContext`). `hudDress.ts` holds the tokens, inks and faces,
`glassLayer.ts` lays each pane under the HUD's canvas (a DOM panel carries its own,
`GlassBacking.tsx`), `hudDressKit.ts` draws what stands on the glass, and `App.css` dresses
the DOM panels from `data-dress`.
A chrome draw names a role (`CHROME.text`, `this.kit.panel`) and never a material or a
`UI` chrome ink. An information ink stays `UI`'s: a dress owns no SIG band, tier or threat.
A recipe draws inside the box it is handed, which `hudDress.test.ts` measures.

A menu's panel is `MenuPanel.tsx`, and a dialog over a match puts the HUD away under its outline
(`standOver.ts`). **Nothing from a pane out to the page may make a stacking context**, a `z-index`,
a transform or an opacity among them: the field's cap is a blend, and Chromium hands a pane inside
one an empty backdrop, so the glass goes flat and says nothing. `menuGlass.test.ts` reads
`App.css` for it.

## Words on screen

A string a player sees names what they see and do, never a doc section or an issue number
(#1883); `bindings.test.ts` holds the reserved-key reasons to it. An
objective's status word comes from `objectiveWords.ts`, which words a task, a rule and a
budget differently, and never from a table of its own.

Related: `CLAUDE.md` (the root file — the wire, import extensions, constants, CI) ·
`docs/graphics-standards.md` (the gates anything visual clears, screenshot included) ·
`.claude/skills/run-game/SKILL.md` (driving the real client headless)
