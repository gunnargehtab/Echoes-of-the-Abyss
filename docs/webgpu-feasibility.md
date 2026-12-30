# WebGPU and TSL — a feasibility note

*Box 8 of [#974](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/974), written
for [#1007](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1007) on 3 October 2026
and read again on 27 December.* This is the reading a migration decision is taken from, and it
takes none. It lists what moving the conn view to `WebGPURenderer` and TSL would touch, what
each shader patch becomes, and where the new renderer behaves differently enough to break a
SPEC. [art-direction.md](art-direction.md) row 8 defers the migration until that decision.
Nothing here changes the shipped renderer.

*Low went on 30 December 2026 ([graphics-standards.md](graphics-standards.md) gate 6): every match
is drawn as High. What is read of Low below stands as it was read, and a migration owes Low
nothing. What is drawn unlit now is the campaign board's chart, on 300 calls and 400 k
triangles, and the tactical pass over a match's world still ends as Low did.*

**Read against** three **r187**, the client's own copy, at `1b50bed7a`. Every renderer fact
below names a file under `packages/frontend/node_modules/three/src`; the root's
`node_modules/three` is still r169, for the hull scripts. A fact marked *(run)* was run as well
as read, beside `WebGLRenderer` where it has a counterpart:
[issue-1007](screenshots/issue-1007/README.md) holds the scripts and what they said. The first
reading was against r169. A migration on a later release runs the scripts again and re-reads the
rest.

Three of High's shaders are younger than that commit, and the counts and tables below leave them
out: a lost hull thinning away (`hullWreck.ts`, `thinAway`), the arch's falling stones
(`archFall.ts`, `loosened`) and the dust of that fall (`fallDust.ts`). Some of what they count is
gone since, all of it on 30 December: the motes that fall raised at Low, in `landmarkSift.ts`
([#2432](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2432)); the Dream Loop study,
in `dreamLoop.ts` and `dreamLightHalos.ts`, development-only; and `worldBorder.ts`'s two patches, for
which the chart has one, `installDetailShading`. Shaders the tables do list have been edited
since too, `litGround.ts` and `groundShadows.ts` among them. This names every file under `game/`
that holds a shader and has changed since, whether or not the shader is what changed:

```bash
git diff --name-only 1b50bed7a -- packages/frontend/src/game \
  | xargs grep -lE 'onBeforeCompile|ShaderMaterial|\bvec[234]\b'
```

## The answer

Every patch has a TSL equivalent. Under r169 three things stood in the way beneath the patches.
Under r187 only the second does:

1. **Tone mapping belongs to the material again.** `DirectRenderPipeline` ends every material
   that brings no `fragmentNode` in one node of ours, so the curve, gate 3's glow, the encode
   and the water's fog are written once. A small frame of Low's kinds of surface drew the same
   in both renderers, to 1 of 255, away from antialiased edges *(run)*.
2. **A point is still one pixel.** Each sized point becomes a quad of two triangles.
3. **The halo's depth copy works.** r187 gives the copy the canvas's own four samples *(run)*.

What has grown is the work, and it grows with every step of the look:

| Bound to WebGL | 3 October | 27 December | Of these, development-only |
| --- | ---: | ---: | ---: |
| Sites that set `onBeforeCompile` | 8 | 37 | 4 |
| `ShaderMaterial`s | 8 | 22 | 3 |
| Clouds of sized points | 4 | 18 | 1 |
| Places that make a render target | 1 | 8 | 2 |
| Test files that handle GLSL text | 5 of 73 | 39 of 177 | — |

Two things were not read in October:

- **The CPU.** At 270 draws, near Low's dearest frame, a straight port takes about twice the main
  thread's time. Render bundles take back about half of that, from a frame drawn in two parts
  ("What it costs the CPU", below).
- **A limit High already stands at.** WebGPU promises a fragment 16 values from its vertices.
  Most of the Consortium's cladding hands over 16 today, and the Bulwark's 17 ("Traps in the
  patches").

So the migration is still no renderer-constructor swap, as row 8 says, but nothing blocks it. It
is a rewrite of the client's shaders, and of its clouds as geometry.

## What depends on WebGL today

### The `onBeforeCompile` patches

Each string-replaces lines of three's built-in GLSL and keys its program apart with
`customProgramCacheKey`. Twenty chain onto an earlier hook and seventeen replace it; the ground
past the map's edge wears five. `rosterBatches.ts` also copies a hook onto a solo lamp's clone,
which is no patch of its own. **The ending** is the one node "Tone mapping" describes, below. All
paths are under `packages/frontend/src/game/`.

| Site | What it draws | In TSL |
| --- | --- | --- |
| **The ground** | | |
| `surveyInk.ts`, `installSurveyInk` | Coastlines, solid against rock and dashed between biomes, in the ground's own shader; at High, an overlay | `colorNode`; the overlay's fade in the ending |
| `seabedDetail.ts`, `installGroundDetail` | Silt dunes, ripples and scours, and High's cracked basalt | `colorNode` |
| `litGround.ts`, `installLitGround` and `installLitRoof` | High's light on the ground and on a passage's roof | `colorNode`: a basic node material's light is its colour |
| `roofStone.ts`, `installRoofStone` | The grain of a passage's roof | `colorNode` |
| `veilShading.ts`, `installDisplayVeil` | The acoustic veil on the ground, the roofs and five of the clouds | `colorNode` |
| `tutorialLook.ts`, `installGroundSurface` | Sorrowgate's paving | `colorNode` |
| `worldBorder.ts`, `installApronShading` and `installOverviewShading` | The exterior's fade, and the seam between its two meshes | `colorNode`, `maskNode` and the ending |
| `litApron.ts`, `installLitBorder` | The same fade on High's ring round a placed mission | `colorNode` and the world pass's fog |
| `outerGround.ts`, `installOuterFall` | High's ground past the map's edge, landing on the water | The world pass's fog |
| `distanceGrade.ts`, `installDistanceGrade` | Sorrowgate's extra fade past the focus, on ground and props | The ending |
| **Own models** | | |
| `modelLighting.ts`, `keepGlowOutsideToneMapping` | Gate 3's pixel half: the curve on surface light, the glow after it | The ending *(run)* |
| `modelLighting.ts`, `readInstanceGlow` | Each hull's own lamp level, and the paint its lamps light | `emissiveNode` and `colorNode`, off an instanced attribute |
| `hullLight.ts`, `installHullLight` | High: the Lid, the pools, the world's sources, the beams and the lanterns on a hull | A lighting node *(run)* |
| `navySurface.ts`, `installNavySurface` | High: a navy's relief and its pigment | `normalNode` and `colorNode`; its shade on indirect light, a lighting model |
| `groundEdge.ts`, `installGroundEdge` | High: the line along a model's creases | `colorNode` |
| `tutorialLook.ts`, `installSurface` | Sorrowgate's laminate and stone | `colorNode`, `roughnessNode` and `normalNode` |
| **Props and the arch** | | |
| `environmentModels.ts`, `patchSway` | Kelp in the current | `positionNode` |
| `veilShading.ts`, `installPropVeil` | The veil on a prop's surface light, and not on its glow | The ending at Low; at High the material's `setupOutput`, before the fog |
| `propBeam.ts`, `installPropBeam` | High: beams on what stands in them | A lighting node |
| `landmarkLight.ts`, `chain`, which five patches share | The arch's lamp levels, pools and court bounce, its hung fittings and its falling debris | `emissiveNode`, a lighting node and `positionNode` |
| **Life, at High** | | |
| `lifeLight.ts`, `installLifeLight` | The world's light on a swimming body | A lighting node |
| `mantaWing.ts`, `installMantaWing` | The manta's stroke, and the glow through its wing | `positionNode`, `normalNode` and a lighting node |
| `jellyLight.ts`, `jellyMembrane`; `combLight.ts`, `combMembrane` | A jelly's lit skin, and a comb jelly's | `colorNode`; the jelly's squeeze in `positionNode` |
| **Clouds of points** | | |
| `lifeGlow.ts`, `lifeGlowMaterial`; `jellyLight.ts`, `JellyLights` | High: a fry's light, photophores, comb rows and a jelly's beads | An instanced sprite |
| `beamMotes.ts`; `ventSmoke.ts` | High: snow in a beam, smoke over a vent | An instanced sprite |
| `ventPlume.ts`; `fieldHaze.ts`; `landmarkSift.ts`, `makeMaterial`, which two clouds share | Steam, a field's haze, the arch's sift and its collapse | An instanced sprite |
| **Development-only** | | |
| `dreamLoop.ts`, two; `archMask.ts`, two | The Dream Loop study, and the mask the arch's capture reads | May be dropped rather than ported |

### The same dependency without a hook

| Site | What it is | What binds it to WebGL |
| --- | --- | --- |
| `water.ts`, `installWaterFog` | Rewrites three's four global fog chunks, one half for the canvas and one for High's world pass | `ShaderChunk` feeds only WebGL programs |
| `water.ts`, `faunaStipple.ts`, `groundShadows.ts` | The backdrop, the marine snow, the public-life stipple and an own hull's shadow at High, four `ShaderMaterial`s | GLSL source; the snow and the stipple draw sized points |
| `highFrame.ts`, `highChain.ts`, `lightVolumes.ts`, `searchlightVolumes.ts`, `searchlightCast.ts`, `standCast.ts` | High's own passes, ten | GLSL source |
| `lampHaloPass.ts`, `chromaticSplit.ts` | The halo's four passes and the split's one | GLSL source |
| `lampHaloPass.ts`, `gpuQueueLoad.ts`, `dreamLightHalos.ts` | Development-only: the lamp mask, the timer's load and the Dream Loop's halos | GLSL source |
| `lampHaloPass.ts`, `chromaticSplit.ts`, `highFrame.ts` | The halo's depth blit, the split's colour blit, and each pass's capability check | Raw WebGL 2 calls, and a target's `__webglFramebuffer` |
| `hullWake.ts`, `hullHit.ts`, `gunFire.ts`, `siltPlume.ts`, `workLight.ts`, `ordnanceLayer.ts`, `PerspectiveView.ts` | Seven clouds on three's own `PointsMaterial`: wakes, hits, gunfire, silt, sparks, bubbles and embers | Sized points |
| `PerspectiveView.ts`, `precompile` | Links programs on the driver's threads and holds the canvas until they have (#1495) | `KHR_parallel_shader_compile`, and each material's WebGL program |
| `PerspectiveView.ts`, `mount` | The renderer, its canvas size and stencil bits, and its context-loss listeners | `WebGLRenderer`, `getContext()`, `webglcontextlost` |
| `gpuTimer.ts`, `gpuQueueLoad.ts` | Gate 6's GPU reading, and the load it is queued behind | `EXT_disjoint_timer_query_webgl2` |
| `modelLighting.ts`, `createWaterEnvironment` | The environment's PMREM bake | `PMREMGenerator` takes a `WebGLRenderer` |

The HUD is not in this list. PixiJS draws it from stock shapes, sprites and text, on a canvas
of its own, so its renderer is an option on `Application.init` and moves without the world's.

Thirty-seven test files boot a headless stand-in for `WebGLRenderer`
(`packages/frontend/test/support/`), ten of them among the 39 above. A port rewrites what those
tests hold, not only the code they test.

## What r187's WebGPU renderer does differently

### Patches are dropped without an error

`WebGPURenderer` draws only node materials. `NodeLibrary.fromMaterial`
(`renderers/common/nodes/NodeLibrary.js`) converts a built-in material by copying every
property onto its node class, `onBeforeCompile` included, and nothing on this side ever calls
that hook. A blue material patched to draw red draws blue, and the console says nothing
*(run)*. A `ShaderMaterial` has no node class: `nodes/core/NodeBuilder.js:3632` logs that it
"is not compatible", and it draws black *(run)*.

The fallback is no escape. Without WebGPU, `WebGPURenderer` runs its own WebGL 2 backend
(`renderers/webgpu/WebGPURenderer.js`), which builds the same node materials and drops the same
patches *(run)*.

### Tone mapping

By default r187 still draws the scene into a half-float target and applies the curve and the
encode to the whole frame in one output pass (`needsFrameBufferTarget`,
`renderers/common/Renderer.js:2932`). Every unlit layer would take ACES, a lamp's emission
would fade toward white, and every transparent layer would blend in linear light.

`DirectRenderPipeline` (`renderers/common/DirectRenderPipeline.js`) is the way round. It draws
straight to the 4× canvas, so blending stays encoded, where the loudness ladder was measured
([map-visuals.md](map-visuals.md) §5). It takes one output node of ours and puts it at the end
of every material, save one that brings a `fragmentNode`, which is written out as it stands
(`materials/nodes/NodeMaterial.js:525`) *(run)*. Nothing on this side reads `toneMapped`, but
that node can, off the material it is built for. So Low's whole ending is one node *(run)*:

1. where `toneMapped` is on, ACES on `output.rgb − emissive`, then `emissive` added, then the
   sum held at white along its hue, as `keepGlowOutsideToneMapping` does;
2. the encode;
3. where `fog` is on, the water at the fragment's own depth, mixed over encoded values as
   `installWaterFog` mixes it (#1016).

`scene.fog` stays unset, since r187 mixes its own fog in linear light before the ending
(`NodeMaterial.js:1150`). Four patches add a branch each: the prop veil, the distance grade, the
exterior's fade and the ink overlay. A ported shader material that draws on the canvas, the
backdrop or the snow say, fills `colorNode` to take the ending, or brings one of its own.

High asks less. Its world pass already draws linear light into a target of its own, and its
composite runs the curve (`highFrame.ts`), which is the shape r187 expects. The direct route
leaves a draw into a target alone, so that pass's half of the fog is a `scene.fogNode`, which
may write alpha as the chunk does, and the props' veil drains in `setupOutput`
(`NodeMaterial.js:1206`), before it. The tactical pass over it ends as Low does.

Three things follow the direct route:

- **The fallback loses the canvas's antialiasing**, as the pipeline's own notes say *(run)*. A
  4-sample target puts it back, for one full-screen copy more: read back from that target, the
  fallback draws today's frame to 1 of 255, edges and all *(run)*.
- **`compileAsync` builds the wrong programs.** The pipeline has no compile of its own, and
  every material is built again on the first frame *(run)*. Setting the pipeline's context
  round the call fixes it *(run)*, through a private field, or `precompile` loses what #1495
  bought.
- **A material's own ending still works.** `outputNode` runs first and the pipeline's node
  after it (`NodeMaterial.js:547`).

### A point is one pixel

WebGPU's point-list primitive has no size, and the fallback writes `gl_PointSize = 1.0`
(`renderers/webgl-fallback/nodes/GLSLNodeBuilder.js:1749`). A 20-pixel point lights one pixel's
worth of the canvas *(run)*. The size is honoured when the same `PointsNodeMaterial` is drawn on
a `Sprite` with a `count` (`materials/nodes/PointsNodeMaterial.js`), with `uv()` in place of
`gl_PointCoord`: a thousand points are one draw and 2,000 triangles *(run)*. r169's
`InstancedPointsNodeMaterial` is gone.

Each cloud keeps its one draw call and gains two triangles a point. `beamMotes.ts` and
`JellyLights` already draw an instance a beam and an instance a jelly: as sprites the instance is
the point, so each works its beam or its bell out of `instanceIndex`.

A quad also runs the vertex program four times where a point ran it once, and High's clouds work
out their light there: a mote reads the ground's heights and its beam's tile in it. A compute
pass could work each out once, which would be the client's first use for one.

### The halo's and the split's copies

`copyFramebufferToTexture` now gives a depth texture the canvas's own sample count
(`renderers/webgpu/utils/WebGPUUtils.js:104`), so the 4× depth copies, stencil and all, and
a later pass reads it *(run)*. The split's colour copy hands back the encoded canvas exactly
*(run)*, and a second draw onto the canvas obeys the stencil the first one marked, as the
halo's composite must *(run)*. What changes:

- **Each copy moves inside the canvas pass it follows**, to the last object's `onAfterRender`.
  Asked for after the pass, as the client does today, the depth copy is refused *(run)*.
- **The splats test against the copy themselves.** Four samples cannot be the depth buffer of
  a one-sample target, so each splat reads the copy's first sample and discards.
- **The copy is four times the size**, at least 16 bytes a pixel where the resolved one is 4.

### High's targets

The world target's depth texture stays at four samples, and a later pass reads its first
*(run)*. Half-float targets, `frag_depth` for the composite and the beams' shadow tiles are core
WebGPU. One trap: r187 clamps what a lit or basic node material writes at zero
(`NodeMaterial.js:537`), alpha with it. The wall under a map's edge writes a hair under zero to
say it is open water (`openWaterSurface`), so it has to write through `fragmentNode`, which
keeps it *(run)*.

### Start-up, timing, loss and counting

- **Start-up.** `init()` is asynchronous, and a `render()` before it throws
  (`Renderer.js:1823`). `PerspectiveView.mount` returns a boolean synchronously today.
- **Timing.** `trackTimestamp: true` and `renderer.resolveTimestampsAsync()` read the GPU's
  time where the adapter has `timestamp-query` *(run)*, without r169's asynchronous frame.
  Every reading in gate 6 is a WebGL reading and would be taken again.
- **Loss.** r187 listens for a lost device, logs it and stops drawing (`_onDeviceLost`,
  `Renderer.js:1627`). It restores nothing, where three's WebGL side rebuilds itself: the view
  would build a new renderer.
- **Environment.** `PMREMGenerator.fromEquirectangular` is the call it is today, once `init()`
  is done. The client's water bakes to the same 0.5 MiB target and lights a metal ball the
  same, 0.7 % apart at most *(run)*.
- **Reading back** is asynchronous only (`readRenderTargetPixelsAsync`). The halo's check and
  the captures read synchronously.
- **Counting.** `Info` keeps `autoReset`, so gate 6's whole-frame count carries over, but for a
  replayed bundle, which it leaves out *(run)*. Its names move: `render.drawCalls`, and
  `memory.programs` as a number.

### A derivative in a branch

WGSL refuses `fwidth`, `dFdx` and a texture sample without a level where control flow depends
on the pixel. three turns that check off everywhere but Firefox and Deno
(`renderers/webgpu/nodes/WGSLNodeBuilder.js:281`), so there such a line compiles and reads an
undefined value, and Firefox refuses the shader. The searchlights already read by explicit level
inside their loops, and the survey ink takes its derivatives first. One line would be refused:
High's occlusion pass takes `dFdx` after an early return (`highChain.ts`, `AO_FRAGMENT`).

## Traps in the patches

- **Sixteen values.** WebGPU promises a fragment 16 values from its vertices, with a two-sided
  material's facing counted as one, and three asks the device for no more. A device of the lesser
  compatibility level, which r187 also accepts (`renderers/webgpu/WebGPUBackend.js:217`), promises
  15. One past the limit and the pipeline is refused, so the material draws nothing *(run)*.
  Ported line for line, 81 of the Consortium's 120 cladding materials at High would stand at the
  limit and the Bulwark's three over it; no other navy passes 14 *(run)*. They fit once they
  share: a hull's place, the fog's depth and its height all come of `positionView` and
  `positionWorld`. A device also gives more when asked, by `requiredLimits` *(run)*.
- **An offset before the instance matrix.** r187 applies `positionNode` after it
  (`NodeMaterial.js:800`). The sway, the manta's stroke and the jelly's squeeze are
  object-space before it, so that each instance's own yaw turns them. Their node starts from
  `positionGeometry`, adds the offset and applies the instance's matrix itself.
- **The props' instance colour.** r187 multiplies `instanceColor` into the diffuse of any mesh
  that has one, after `colorNode` (`NodeMaterial.js:849`). The props carry the veil's shade
  there, which `installPropVeil` takes off the diffuse. It moves to an attribute of another
  name.
- **Light inside three's sums.** A material adds terms by overriding `setupMaterialLightings`
  to return a `LightingNode`: one writes `irradiance` and `radiance`, and hands a beam to
  `setupDirectLight`. Done so, light added as `hullLight.ts` adds it lands 0.01 % off WebGL's
  on average *(run)*. `hullLight.ts` also scales the rig's two lights by the model's depth, so
  its material brings a rig of its own in `lightsNode`.
- **The computed bumps.** `bumpMap` samples a texture at offset UVs
  (`nodes/display/BumpMapNode.js`), so it cannot take the height Sorrowgate's surface works
  out. The patch's own derivative step ports line for line into a `normalNode`.
- **The backdrop.** `scene.backgroundNode` draws a 32 × 32 sphere, 1,984 triangles
  (`renderers/common/Background.js:131`), and by the direct route so does the plain colour
  `scene.background` holds today *(run)*, which goes. The backdrop stays two, as a node material
  whose `vertexNode` writes clip space, and so do the halo's, the split's and High's full-screen
  draws.
- **The map's rim** is a `LineLoop`, which the renderer refuses on both backends *(run)*. It
  becomes a closed `Line`.
- **A glass roof at High** blends by a constant alpha (`water.ts`, `blendSwimByCoverage`). WebGPU
  has no such factor. three reads the constant's colour in its place, black unless set, and the
  roof's own colour is lost; `blendColor` at the same share brings it back *(run)*.
- **A place out of depth.** Four of High's shaders rebuild one from `depth * 2.0 - 1.0`. WebGPU's
  depth starts at 0 and its rows at the top, and the fallback's do not. three's `getViewPosition`
  (`nodes/utils/PostProcessingUtils.js:33`) minds both.
- **A chain becomes calls.** `ink(veil(detail(base)))` says what a chain of hooks and their
  keys says today.

## What it costs the CPU

Low's dearest frames are limited by the CPU: from 70 calls to 270 the whole frame grows by
about 5 ms and the GPU's part by 0.1
([issue-2319](screenshots/issue-2319/README.md#on-the-gtx-1070)). So the draws were timed in both
renderers, each with a geometry and a lit material of its own, as an own model's parts have.
These are milliseconds of the main thread a frame, the middle of three runs *(run)*:

| Draws | `WebGLRenderer` | `WebGPURenderer`, direct route | The same, bundled | Its default route | Its WebGL 2 fallback |
| --- | ---: | ---: | ---: | ---: | ---: |
| 70 models' parts, half of them moving | 0.45 | 0.61 | — | 0.74 | 0.79 |
| 270 models' parts, half of them moving | 1.26 | 2.57 | 1.93 | 2.69 | 2.77 |
| 270 plain meshes, all still | 1.13 | 1.46 | 0.30 | 1.75 | 1.74 |

- **Ported straight across, a draw costs the CPU more**: about twice as much for models drawn
  as ours are, 28 % of whose draws are lamps that mark the canvas's stencil.
- **Render bundles take back about half of that**, which still leaves such models at 1.5 times
  WebGL's cost. What stands still comes out far below it. `BundleGroup` records its draws once
  and replays them, and models may move inside one: three refreshes their buffers and records
  nothing again *(run)*.
- **They split the frame in two.** A pass replays its bundles after everything else in it
  (`renderers/webgpu/WebGPUBackend.js:1422`), so a bundled hull covers a mark blended in front of
  it, and a copy taken in that pass misses it *(run)*. And a bundle cannot record a draw that
  marks the stencil: r187 throws (`WebGPUBackend.js:2119`) *(run)*. So the bundles go in a
  `render()` of their own, first, and the lamps and every mark in a second. A lamp left loose in
  the first is marked before the bundled plate that hides it, which is #2321 again *(run)*.
- **They have limits of their own.** A bundle draws in the order its group holds, not by
  `renderOrder`. What comes, goes or hides has to ask for a new recording, and nothing in one is
  culled. The WebGL 2 fallback records none (`renderers/common/BundleGroup.js:14`), so its players
  keep the last column. `WebGLRenderer` has no equivalent.
- **This is not the frame.** It leaves out the browser's GPU process and the driver, and a
  container has no GPU to say what either renderer costs them. The script runs on the named GPU
  too, but only a ported view can be read against gate 6.

## What the gates say

- **Gate 3** holds, by the ending above.
- **Gate 6, Low.** The quads add 14,000 triangles for the snow, 6,912 for a skirmish's five
  Tetherjelly fields and six Lampfry shoals, and at most 5,880 for the embers, silt, gunfire,
  wakes, hits, sparks and bubbles together; steam is 28 a chimney and haze 96 a field. The dearest
  frame counted is already 420 k against 400 k ([graphics-standards.md](graphics-standards.md)).
  The halo's targets grow by 12 bytes a pixel: 21.4 MiB becomes about 36 at 1440 × 900, past the
  line that caps it.
- **Gate 6, High.** The snow in one beam is 36,000 motes, so 72,000 triangles a beam and 432,000
  at six. High caps triangles in the crater alone, at 950,000. That read 897,551 with three beams
  ([issue-2175](screenshots/issue-2175/README.md#the-searchlight-looks-promotion-run)), and
  counted no point: those beams' motes and its 41,375 jelly lights would add 298,750. Elsewhere
  the 8 ms binds, and the display's interval, where a port's CPU time would land.
- **Gate 8** is untouched. The player's view keeps its one camera, a searchlight's lamp keeps the
  one the gate licenses, and every full-screen draw writes clip space.
- **Every accepted look** is matched and read again, since each was accepted on frames
  WebGL drew.

## What the decision weighs

This note is the input, not the call.

**For it.** Render bundles could take most of the CPU's cost out of what stands still, and compute
has a first use in the clouds. `WebGLRenderer` offers neither. And one port serves every player,
through the fallback, at a target and a copy more, though a player without WebGPU gets no bundle
and pays the last column above.

**Against it.** 33 shipped patches, 19 shader materials and 17 clouds, ten of them already among
those, are rewritten with the tests that hold them, and the patches went from 8 to 37 in twelve
weeks. Draws shaped like ours cost the CPU more, bundled or not, where Low is tightest. And no
frame time is out of reach on WebGL: High's dearest view of nine shipped maps reads 5.53 ms of its
8, and Low's dearest frame fits the display's 16.7 ms with a third to spare
([graphics-standards.md](graphics-standards.md), gate 6).

**What would tip it.** An accepted look that needs compute; a draw-call cost that instancing
cannot bring down and a bundle could; or three naming an end for `WebGLRenderer`.

## Related

- [art-direction.md](art-direction.md) — the shared rig and the lamp halo SPECs, High's two
  layers, and the ranked audit whose row 8 this answers
- [graphics-standards.md](graphics-standards.md) — gates 3, 6 and 8, which bind any migration
- [map-visuals.md](map-visuals.md) — the survey ink (§4) and the ladder it is measured on (§5)
- [visual-reboot.md](visual-reboot.md) — Sorrowgate's surface slice
- [tech-stack.md](tech-stack.md) — the frontend stack this sits in
- [README.md](README.md) — the rest of the design bible
