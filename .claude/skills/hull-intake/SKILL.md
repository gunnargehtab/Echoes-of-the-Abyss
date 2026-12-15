---
name: hull-intake
description: Validate a GLB export (unit, structure or environment prop) and bake its top-down review maps plus a report of what it contains. Use whenever a GLB or glTF arrives, or when asked to check, inspect, convert, import or "bring in" a 3D model. Prefer it over improvising a three.js or Blender setup — this container has no Blender.
---

# Hull intake — from GLB export to repo assets

Claude Design (and most 3D tools) export GLB, and GLB is the format of record
here rather than OBJ+MTL because glTF carries a first-class emissive channel
and MTL drops it — emissive is the style: glow encodes loudness
(`docs/style-neon-noir.md`). Since the three-layer-ocean revision the game
**does** load approved GLBs at runtime — the conn view renders own-force
hulls and structures as meshes (`rosterModels.ts`) and environment props as
instanced meshes (`environmentModels.ts`) — while the baked maps remain the
loading fallback and the sonar scope's sprite language
(`packages/frontend/src/game/hullTextures.ts`). Intake is the one gate both
paths pass through (`docs/graphics-standards.md` gate 2). The harness runs in the
Playwright Chromium this repository already verifies, so there is nothing to set up
by hand.

## 1. Bake

```bash
node .claude/skills/hull-intake/scripts/bake.mjs <model.glb> \
  --length-m <metres> --out /tmp/hull-intake/<unit>
```

`--length-m` is the design hull length from `HULL_LENGTH_M` in
`packages/frontend/src/game/silhouettes.ts` (Light Scout 60, Corvette 80,
Cruiser 130, Abyssal Submersible 95, Harvester 75). The harness rescales the
export to it, auto-rotates if the exporter put length on Z instead of X, and
renders five top-down orthographic passes in headless Chromium
(three.js is fetched once into a temp prefix; nothing is added to the repo):

| Map | What it is | Why it exists |
| --- | --- | --- |
| `albedo.png` | Unlit base colour, transparent ground | Hull cladding + free sprite mask |
| `finish.png` | The albedo without the navy's trim sheet | What the sprite reads a finish's share of ink from, as the mesh reads its material (#2158). The albedo again where no sheet is laid |
| `normal.png` | World-space normals | Review only: smooth or faceted shading shows here. Nothing ships it; the sprite relights from `height.png` |
| `emissive.png` | Emissive channel only, black ground | The glow layer — bright = loud |
| `height.png` | Depth from above, bright = high | Replaces the distance-transform guess |

`meta.json` records mesh/material inventory, sizes, the scale applied, glow
energy (the gate-3 metric in `docs/graphics-standards.md`), and warnings.
It and `tools/hull-models/parts.mjs` are how a session reads a model: a hook
refuses the Read tool on a `.glb` (`.claude/hooks/no-glb-read.mjs`, #899),
because Read prints the binary into context — 625 KB of it for the largest
committed model. Bash, Glob and every script still reach GLBs as before.
Default `--ppm 2` (pixels per metre) matches sprite scale; raise it for
archival maps. `--glow-e <target>` calibrates the emissive map onto a target
glow energy — `tools/hull-maps/build.mjs` passes it from the unit's SIG, so
intake runs measure raw and the shipped maps land on the curve.

**The maps are data, not the game's look.** Every pass draws an unlit material,
with no tone mapping, environment or lights, and `scripts/page.html` pins that.
Since #974 the conn view lights the same GLB with ACES and a static water
environment and adds lamp emission after the curve
(`packages/frontend/src/game/modelLighting.ts`). The baked chart path is that
change's non-target control (`docs/art-direction.md` "Shared model lighting"),
so none of it reaches a map, and gate 3 still sums glow over the untoned
emissive pass. The albedo pass keeps colour and base map only: an export's
occlusion map or vertex colours reach no map, and #1002 decided the baked
occlusion map stays the conn view's (`docs/art-direction.md` "Bevels and baked
occlusion — SPEC"), so a baked model's five maps are the bare model's, byte for byte.

**The bake fails if no material is emissive** — that almost always means the
export dropped the channel, and a glow-less hull is a style bug, not a
preference. Re-export before overriding with `--allow-no-emissive` (only a
deliberately dark hull earns the override).

## 2. Look at the maps — this is the review, not a formality

Open the five PNGs (the Read tool renders them). Check against the
consistency checklist in `docs/asset-prompts-3d.md`, and specifically:

- **emissive**: are the lights where the design says, and does the reported
  glow energy sit near the unit's gate-3 target? Intensity is normalised by
  the pipeline, but placement is not — a Light Scout showing more than
  navigation marks is wrong, and a hull whose energy undershoots even at max
  gain needs its lights reworked as strips, bars or patches.
- **albedo**: faction palette, not generic grey; silhouette readable at
  actual sprite size (the default bake IS actual size — squint test it).
- **height**: raised features (fins, domes, spines) visibly brighter than
  the deck; a flat uniform grey means the model has no relief to light.
- **meta.json warnings**: a Z→X rotation warning means verify the bow points
  +X; a rescale warning is harmless but note the factor.
- **the gain**: a calibrated bake prints `raw E → calibrated E (target, gain
  ×N)`. E is per pixel of the model's plan, so a wider footprint lowers it
  with no lamp touched. A gain at the ×64 cap means the lit area is short;
  add lamps or lit area, never intensity.

The maps look straight down, so they cannot show a model whole. For a model
that changes one already in the repo, look at it lit beside the file it
replaces, and sweep what its parts touch:

```bash
node tools/hull-renders/inspect.mjs <slug> --before <base-sha>
node tools/hull-models/contacts.mjs <slug>
```

The first is a lit before-and-after sheet from fixed cameras, its conn row at
the player's home view. That sheet is lit as a studio, not as the game: its
`OutputPass` curves lamps and plate alike, with bloom (`tools/CLAUDE.md`,
hull-renders). Judge shape and authored finish there, glow in the maps, and the
shipped look in a `run-game` frame. The second lists every pair of parts that
meet. Each pair is a mount or a clip, and #947's review found four clips that
every map and gate had passed.

## 3. File it

Approved model → `docs/concept-art/models/<unit>-<faction>.glb` (flat
naming, beside the plates it descends from). The maps are cheap to re-bake,
so commit the GLB, not the PNGs, unless a doc embeds one.

Wiring the maps into `hullTextures.ts` is a separate, deliberate code change
— don't do it as a side effect of intake. Once that wiring exists, verify in
the real client with the `run-game` skill.

## Environment props — `--category env`

Environment models (the Block 4 kit in `docs/asset-prompts-3d.md`: kelp
clusters, vent chimneys, ruin blocks, crags) pass the same gate in its env
mode:

```bash
node .claude/skills/hull-intake/scripts/bake.mjs <env-model.glb> \
  --category env --footprint-m <metres> --out /tmp/hull-intake/<slug> \
  [--world-light <vent|flora|crystal|ore|civic>]
```

What changes against the hull run, per `docs/graphics-standards.md` gate 2:

- **`--footprint-m` replaces `--length-m`** — the registry `footprintM` from
  `packages/frontend/src/game/environment.ts` (and the Block 4 table). Scale
  is held on the larger horizontal axis; there is no length-on-X yaw, because
  a prop has no bow and stands at a random yaw per instance.
- **The emissive rule is inverted.** Any emissive **fails** unless
  `--world-light` names the family Block 4 licenses for this prop — on the
  ground, the glowing rock is the style bug. `civic` is Block 4b's licence
  and the door takes it for `env-ruin-transit-arch` alone, at
  `--footprint-m 570 --max-materials 4 --max-tris 24000` (12,000 a state,
  two states in one file). `--glow-e` is rejected outright:
  props have no SIG, and gate 3 does not apply to them.
- **Budgets are checked**: triangles against `--max-tris` (default 800, the
  registry fence) and distinct materials against `--max-materials` (default
  2 — each material is a draw call per instance batch, gate 6).
- **Every mesh under one material must carry the same vertex attributes.**
  The runtime merges a material's meshes into one geometry before
  instancing, and three's `mergeGeometries` refuses a bucket whose members
  disagree (a holdfast exported with UVs beside stalks without them). The
  fallback keeps the parts, so the prop still renders — at a draw call per
  part per batch, which is exactly what the material cap bounds. Intake
  fails an env prop on this and warns on a hull.

Claude Design exports (three's `GLTFExporter`) tend to arrive with one
material per part and UVs on some parts only. `prep-env-glb.mjs` fixes both
without touching geometry — it reassigns one material's primitives to
another and strips `TEXCOORD_0` when no material samples a texture:

```bash
node .claude/skills/hull-intake/scripts/prep-env-glb.mjs <export.glb> <out.glb> \
  [--merge <from-material>:<into-material>] [--strip-uv]
```

Run intake on the result; the raw export is what the prompt produced, the
prepared file is what ships.

Review reads the same five maps (the height and albedo passes are the
silhouette check from the 55° camera's point of view), but they are **review
artifacts only** — props ship as the GLB itself, instanced at runtime, and
never appear in the sprite bake or on the sonar scope. File approved props as
`docs/concept-art/models/env-<biome-word>-<thing>.glb`, then add the
registry row in `environment.ts` (slug, footprint, triBudget from the meta,
density, eligibility) as its own deliberate change, and verify with
`run-game` plus the probe's `props` / `propTris` numbers.

## Self-test (no model yet?)

```bash
node .claude/skills/hull-intake/scripts/make-test-glb.mjs /tmp/test-hull.glb
node .claude/skills/hull-intake/scripts/bake.mjs /tmp/test-hull.glb \
  --length-m 60 --out /tmp/hull-intake/self-test
```

The fixture is an elongated hull with one emissive nav light: a correct run
prints five map paths, reports `1 emissive`, warns about the ×15 rescale, and
the emissive map shows exactly one green dot on black.
