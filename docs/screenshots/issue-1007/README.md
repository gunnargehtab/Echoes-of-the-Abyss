# What three's WebGPU renderer does, run rather than read

Evidence for [webgpu-feasibility.md](../../webgpu-feasibility.md), the reading behind
[#1007](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1007). Each fact it marks
*(run)* is one of the readings below. Taken on 27 December 2026 against the client's own three
r187, at `1b50bed7a`.

**Not the game.** Two pages draw the same small scenes, one through `WebGLRenderer` with the
game's own fog, lamp and environment code, imported from `packages/frontend/src/game/`, and one
through `WebGPURenderer` with those written in TSL. A third run puts the second page on its
WebGL 2 fallback.

## Files

| File | What it is |
| --- | --- |
| `check.mjs` | The driver: bundles both pages against the client's three, runs them and compares |
| `scene.mjs` | What both pages draw, and how a draw is timed |
| `webgl.mjs`, `webgpu.mjs` | The two pages |
| `checks.json`, `timing.json` | What they said, with the browser and the GPU that drew them |
| `varyings.mjs` | Counts what each own model's cladding hands its fragments at High; its header has the command |

```bash
node docs/screenshots/issue-1007/check.mjs            # what the renderer does, a few seconds
node docs/screenshots/issue-1007/check.mjs --timing   # what a draw costs the main thread
```

Both write to `.dev-loop/webgpu`, or to `--out`. `--headed --channel msedge` runs either on a
GPU. Headless Chromium offers no WebGPU adapter unless asked, and loses its GPU process on the
first WebGPU canvas under the usual flags: the script passes the set that holds.

## What it does

| Question | `WebGLRenderer` | `WebGPURenderer` | Its WebGL 2 fallback |
| --- | --- | --- | --- |
| A blue material patched to red by `onBeforeCompile` | Red | Blue, and the hook never ran | Blue |
| A `ShaderMaterial` that writes red | Red | Black, "is not compatible" | Black, the same |
| One 20-pixel point | 400 pixels lit | One pixel's worth, over four | The same |
| A `LineLoop` | 381 pixels lit | None, "not supported" | The same |
| A red pane over blue, half of it by a constant alpha | Purple | Blue alone, and purple once `blendColor` is the same half | Purple |
| The small frame below, against `WebGLRenderer`'s | — | 100 of 16,384 pixels off by more than 1 of 255 | 338, and none read back from a 4-sample target |

**The small frame** holds Low's five kinds of ending: fogged ground, a lit hull, a lamp, an
unlit mark, and a glow blended on the canvas. Every pixel off by more than 1 lies on an edge
(`ofThoseOffEdges` is 0), where the two APIs lay their samples differently. On the fallback the
canvas is not antialiased by this route, so more of each edge is off. The 4-sample target was
read back, not copied to the canvas.

| On `WebGPURenderer` | What it read |
| --- | --- |
| The canvas's 4× depth and stencil, copied inside the canvas pass | Four samples, and the depth a later pass should read |
| The same copy asked for after the pass | Refused: the sample counts differ |
| The canvas's colour, copied inside the pass | The encoded colour it holds, exactly |
| A second draw onto the canvas, masked by the first one's stencil | Lands only where the mask lets it |
| A 4-sample half-float target's depth, read in a later pass | The depth it should read |
| An alpha of −0.01 | Kept through `fragmentNode`, and 0 through a basic material's opacity |
| 1,000 sized points as one instanced sprite | One draw, 2,000 triangles |
| The client's environment on a metal ball, against `WebGLRenderer`'s | 0.68 % apart at most, and the same 524,288 bytes |
| Light added inside three's sums, as `hullLight.ts` adds it | 0.01 % apart on average, 4.39 % at most |
| One grey, through `colorNode` and through `fragmentNode`, by the direct route | 137 and 64: the ending skips the second |
| A plain `scene.background` colour, by the direct route | 1,984 triangles |
| 16 values handed to a fragment; 17; 16 and the facing; 17 with the limit asked for | Drew; refused; refused; drew |
| A model moved on each of ten frames inside a `BundleGroup` | Drawn in place on all ten, and recorded on the first alone |
| A bundled model with a mark blended in front of it and a depth copy after it, in one pass | It covers the mark, and the copy misses it |
| The same with the bundle in a `render()` of its own, first | The mark shows, and the copy holds the model |
| `renderer.info` on a frame that replays that bundle | Only the draw outside it |
| A lamp that marks the stencil, recorded in a bundle | r187 throws, "setStencilReference is not a function" |
| The halo's composite over a bundled plate that hides a lamp: the lamp loose beside the bundle, and in a second `render()` | A hole in the first, and right in the second |
| `timestamp-query`, by `resolveTimestampsAsync` | A time came back |
| Pipelines the first frame still builds after `compileAsync` | One by default, the output pass; every material's by the direct route; none once the compile runs under that route's context |

## What High's cladding hands its fragments

`varyings.mjs`, over every committed hull and yard, built as the game builds it at High. A `mat3`
is three values.

| Navy | Materials, by the values they hand over | Most |
| --- | --- | ---: |
| Consortium | 8 at 7, 27 at 14, 1 at 15, **81 at 16**, 3 at 17 | 17, the Bulwark's |
| Directorate | 45 at 7, 1 at 8, 42 at 12, 2 at 13 | 13 |
| Knights | 40 at 7, 36 at 8, 26 at 13, 2 at 14 | 14 |
| Commune | 13 at 7, 12 at 8, 15 at 12, 49 at 13, 22 at 14 | 14 |

## What a draw costs the main thread

Milliseconds inside a frame's `render()`: the median of 120 frames after 60 to warm up, and the
middle of three runs, each in a browser of its own, one at a time. Each draw has a geometry and
a lit material of its own, under two directional lights, a hemisphere and fog, on a 64-pixel
canvas so that drawing costs next to nothing. The page waits for the GPU between frames, outside
the clock.

A model's part is an `InstancedMesh` of four. 28 % of them mark the canvas's stencil and draw
last, as own lamps do: 166 of the 591 draws of one of each own model at Low are lamps.

| Draws | `WebGLRenderer` | `WebGPURenderer`, direct route | The same, bundled | Its default route | Its WebGL 2 fallback |
| --- | ---: | ---: | ---: | ---: | ---: |
| 70 models' parts, half of them moving | 0.45 | 0.61 | — | 0.74 | 0.79 |
| 270 models' parts, half of them moving | 1.26 | 2.57 | 1.93 | 2.69 | 2.77 |
| 270 plain meshes, all still | 1.13 | 1.46 | 0.30 | 1.75 | 1.74 |

**Bundled** is the direct route with its draws in one `BundleGroup`, and the lamps in a second
`render()`, since a bundle cannot hold them. Run against run at 270 parts, the direct route costs
2.0 to 2.3 times what `WebGLRenderer` does, and bundled 1.4 to 1.6.

**What this cannot say.** SwiftShader drew both, so nothing here is GPU time, and what the
browser's GPU process and a real driver spend is left out, for either renderer. A frame on the
named GPU is gate 6's to read, and only a ported view would give one.

Related: [webgpu-feasibility.md](../../webgpu-feasibility.md) ·
[graphics-standards.md](../../graphics-standards.md) gates 3 and 6 ·
[issue-2319](../issue-2319/README.md)
