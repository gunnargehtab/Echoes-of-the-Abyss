# Graphics Standards — the acceptance bar

[art-direction.md](art-direction.md) says what things *look like*. This document says what
is *allowed to ship*. It exists so that "high standards for graphics" is a checklist a
reviewer can run, not a feeling — every rule here is a gate with a yes/no answer, and a
visual change that cannot answer yes to all of them does not merge.

The register throughout is the game's own: detail is something you **own**, never
something you are shown, and glow is never decoration — it is loudness made visible.

Since 11 November 2026 the picture is two layers under two laws
([art-direction.md](art-direction.md#two-layers-two-laws)). The gates below bind the
tactical layer at both graphics qualities, and the world layer at Low. At High the world
layer is lit, inside that section's seven limits. No gate is retired: gates 1 to 5, 7 and
8 bind a High change as they bind any other, and gate 6 bounds it by frame time.

## The pipeline of record

There is exactly one way a hull or structure gets its shipped look, with one documented
fallback. Nothing ships outside these two paths.

```text
Claude Design prompt kit          docs/asset-prompts-3d.md   (prompts transcribe art-direction.md)
        │
        ▼
GLB export → hull-intake bake     .claude/skills/hull-intake (validates + renders review maps)
        │
        ▼
Approved model committed          docs/concept-art/models/*.glb
        │
        ▼
Offline map render                node tools/hull-maps/build.mjs
        │                         (albedo · height · emissive · finish PNGs, 4 px/m units, 1.5 px/m structures)
        ▼
Load-time sprite bake             packages/frontend/src/game/hullTextures.ts
                                  (lit per pixel, recoloured per faction)
```

**Where the GLB comes from.** Every approved model in `docs/concept-art/models/` is
`THREE.GLTFExporter` output — a scene of named primitive parts, no sculpts, and no texture
but the occlusion map a script bakes in
([art-direction.md](art-direction.md#bevels-and-baked-occlusion--spec)); a trim sheet
([art-direction.md](art-direction.md#uv-layout-and-trim-sheets--spec)) is the navy's, drawn
once into the client's assets, and leaves a model only a UV layout and a name. The
Bulwark is `pressure_hull` + `armour_tier_1..3` + `flank_plate_p0..p3`; the
Dredge is `tergite_0..n` + `tergite_lip_0..n` + `tergite_spine_0..n`. Because those
repeating series are loops, a hull can be *built* as well as exported, and
`tools/hull-models/` is that path: a shared kit (metres, bow on +X, port on -z, the
export), one module a navy holding its shape language, and one script a model composing
from it.

```text
node tools/hull-models/hulls/<hull>.mjs → docs/concept-art/models/<hull>-<navy>.glb → intake
node tools/hull-models/structures/<kind>-<navy>.mjs → docs/concept-art/models/<kind>-<navy>.glb → intake
node tools/hull-models/props/<thing>.mjs → docs/concept-art/models/env-<thing>.glb → intake --category env
```

A structure is the same path with a different vocabulary. A navy's module holds a
base / mount / head / barrel family beside its hull builders, because a settlement is
one architecture grown four ways and that repetition is exactly where a module pays.
Two things differ from a hull and both come from the kind rather than the script:
scale is held on the footprint diameter (`lengthM` in `tools/hull-maps/models.mjs` is
2 × `radiusM`), and no plan outline is generated, because a structure renders from its
map rather than from a polygon under the Asymmetric Fidelity Law.

An environment prop is the same path again (#869), with `seabed.mjs` where a navy's module
would be, since a prop belongs to nobody. Scale is held on the registry `footprintM`,
the larger horizontal axis, with no yaw and no outline, which is "The environment branch"
below. Intake, the scripts, the renders and the runtime take that axis by one measure,
the parts' own boxes through their transforms, which `PropSpec.footprintM` names (#876).

This changes where a GLB comes from, never whether it is checked: the script's output goes
through `hull-intake` and gates 2–5 exactly as a hand-exported one does, and a warning-free
bake is still the bar. What it buys is that a hull becomes editable, diffable and
restylable — a navy's whole fleet can be re-proportioned by editing its faction module
rather than by re-authoring seventeen binaries. The prompt kit stays canonical: a hull
script transcribes its `docs/asset-prompts-3d.md` block the way the constants transcribe a
design doc, and the prose is what it answers to when the two disagree.

Two things hold a script and its file together. The kit measures the light rule before
intake can: on every export it rasterises the scene from above at the maps' own 4 px/m and
names each lit part that shows less than a cell of plan area — a lamp on a vertical face,
a glow inside a horn, a flood under a deck. And `npm run check:models` (CI's `build` job)
rebuilds every hull and every structure in a scratch directory and fails on any part that
differs from the committed GLB, its material's values and its normals included, so a
faction module cannot be edited without the models it moves being re-run and committed with
it. It also reads the committed files as a set and fails on a material name that carries
two values inside one navy — [asset-prompts-3d.md](asset-prompts-3d.md) Block 2b's "one
name, one value", which `node tools/hull-models/finishes.mjs` lists on its own. And since
that tool places a model by its `-<navy>.glb` suffix, the check fails on a model file whose
name places it in no navy and is not an `env-` prop (a prop belongs to none), which the
tool would otherwise skip unread. Each navy's module holds one `ink` table for the same
reason, so re-finishing a fleet is one edit (#888).

**Neither holds a port to the model it ported.** A port replaces the hand-exported binary
with the script's own output, so from that commit on the round-trip check is comparing the
script against itself, and a shape the port moved moved in both halves at once. The only
witness to what the hull used to be is the pre-port binary in git history:
`node tools/hull-models/diff.mjs <slug>` reads it back, divides out the one uniform root
scale a metre-true port is expected to introduce, and lists what survives — per part, in
metres, with triangle-count and ordering changes called out separately. It is not a gate
and fails nothing: a port is allowed to move a bound, and only a reader can say whether a
given millimetre was a transcription or a decision. It exists so that reading costs a
minute, because the alternative is what #594 demonstrated — three shape decisions, green
on every gate, because every gate was reading the file the port had already rewritten.
`node tools/hull-models/parts.mjs <model.glb>` is the reader on the other side of a port:
it prints a committed file the way a script is written — each node's transform, which
primitive its buffer is, every material with its finish — so a port is transcribed from
the file rather than from an issue's description of it.

**The plan outline is drawn once.** A kind with an approved model no longer carries its
plan shape twice — once in the GLB and once typed out by hand as `HULL_OUTLINE` fractions.
`tools/hull-maps/outlines.mjs` cuts each model's plan section from the GLB, normalised as
the bake normalises it, smooths off anything narrower along the hull than a couple of
metres (a spine, a folded limb — a return is the mass of the hull, not its bristles) and
writes the result into `packages/frontend/src/game/hullOutlines.generated.ts`, which is
committed and which the same round-trip check holds to the models. The runtime still reads
an array for all thirty-six kinds — generated for the modelled ones, hand-drawn for the
rest — and never a GLB, because the procedural sprite baker rasterises it and has to be
free. No track is drawn as its outline (#1993).

**Fallback:** a unit or structure with no approved model bakes procedurally — units from a
distance-transform heightfield guessed from `HULL_OUTLINE`, clad in
[Plate V](concept-art/plate-05-submarine-classes.png); structures from slab-and-landmark
architecture. That is an intended state for unfinished art, not a third art style: the
procedural and model-backed paths share one lighting model (`bake.ts`) precisely so the
two cannot drift into different-looking navies.

**The environment branch.** Environment props — kelp clusters, vent chimneys, ruin
blocks, crags — enter through the same front door and ship by a shorter road, because a
prop is a mesh, not a sprite:

```text
Claude Design prompt kit          docs/asset-prompts-3d.md   (Block 4 — ENVIRONMENT)
        │
        ▼
GLB export → hull-intake bake     .claude/skills/hull-intake --category env
        │                         (validates scale, tris, materials, licensed light)
        ▼
Approved model committed          docs/concept-art/models/env-*.glb
                                  (written by tools/hull-models/props/, #869)
        │
        ▼
Runtime instancing                packages/frontend/src/game/environment registry
                                  (deterministic scatter from the terrain grid, the
                                  room's resource fields and its kelp beds; no offline
                                  map render — props have no chart presence)
```

Props never appear on the sonar scope or in the sprite bake: they are world dressing,
render-only by the same law as the seabed's detail relief, and the scope stays the flat
chart. Their procedural fallback is the seabed bake itself — a biome with no approved
props reads through relief and mottle alone.

The front door admits one design. Every `env-*.glb` in `docs/concept-art/models/` is a
Claude Design model from the Block 4 batch, or a script's model from its block where the
block says so (the dome shard, the nodule bed, and the arch study's public landmark in
Block 4b), intaken with `--category env` against its row's footprint, cap and licensed
light and committed slug for slug; the registry, the
placement rules and the kelp sway read the file, never its author. Since #869 each file
is written by a script under `tools/hull-models/props/` that ports its approved model
part for part, as Phase 3 of #540 ported the roster, so `npm run check:models` holds the
script and the file together and `diff.mjs` reads a port against the Claude Design
binary in git history. A deterministic generator stood in for that batch while the
runtime was ahead of it, and was retired when the last row landed. A port is not that
generator come back: it writes the approved model, not a stand-in. A row with no
approved model is an absence, and the biome reads through relief and mottle alone,
which is the fallback above. Replacing a model goes through its script: port the new
export into it, run it, intake, commit the GLB with the script, and update the registry
row's triangle count. The run-game screenshot in the PR is its review.

## The gates

### 1. Model-backed or deliberately procedural — no third path

Every shipped visual either bakes from an approved model in `docs/concept-art/models/` or
uses the documented procedural fallback. No hand-painted one-off sprites, no
per-unit special-case rendering code, no "temporary" art that bypasses the shared bake.
Vector primitives are legal in exactly three places, all deliberate: the loading fallback,
enemy contacts still capped by the Asymmetric Fidelity Law (every tier below Track, and a
Tier-4 creature's dots or ordnance's disc, live or ghosted — gate 5), and construction sites, which read as scaffolding on purpose
until commissioned.

The same law covers the ground. An environment visual is either an approved `env-*` model
instanced by the environment registry, or the documented procedural seabed bake (relief,
mottle, embers) — no hand-placed one-off decor, no per-map special-case dressing code.
Prop *placement* is itself part of the rule: deterministic from the published terrain
grid and the resource fields the room publishes once per match and never updates, identical on every client, and
render-only — the simulation never reads where a prop stands. A field's ore stands by the
same rule (#1555): its position, kind and starting stock are map data like the grid, and
its depletion is not, so a bed reads none of it and a field looks the same full and mined
out. A marked kelp bed grows by it too
([#2366](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2366)): the room
publishes each bed's position and radius with the map, a garden's among them, and its
plants stand in groves inside that ring, each whole on level Kelp Forest. No other kelp
stands in it, so no kelp is left upright there when it opens. What is left of a
bed's crop is not map data either. The wire says only whether a bed grips, so that is all
its plants may say: they lie down while it does not ([hazards.md](hazards.md) §4), and a
bed half cut looks like a whole one.

**Gardens** ([#2381](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2381)). A
map may be named a garden, in a shared list beside the landmarks' and outside its ground
([maps.md](maps.md#how-a-map-is-written)). That is public map data like the grid,
identical on every client, and the simulation never reads it. It is no per-map dressing
code: the name turns on one rule, the same for every garden, by which each cell of the
map's open Kelp Forest stands its plants in a line, each whole on level kelp under open
water ([art-direction.md](art-direction.md), "Environmental Shapes"), and what people left
keeps off its kelp. A cell answers for itself, so ground a mission sows stands its own and
moves no other. A map whose kelp is wild is not named.

**Wall reefs** ([#2368](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2368)). At
High the coral growth also stands at the foot of a kelp wall, by one rule for every map
([art-direction.md](art-direction.md), "Environmental Shapes"). It reads a cell and the four
beside it, so a ground delta moves only the reef next to it, and a growth gives way to
whatever else stands there. On a map drawn worn the ground at the foot says which model stands:
the vent chimney on a Thermal Vein, the coral growth on Open Water, and none elsewhere
([#2455](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2455)).

**Public landmarks** ([#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637)).
A map may name one approved `env-*` model at a fixed anchor, yaw and canonical scale, with
the cells it stands on, in a shared table keyed by its id, beside its ground and outside it
([maps.md](maps.md#how-a-map-is-written)). Its origin stands at its anchor cell's floor in the
map's literal, so ground that changes under it never lifts it. That is not hand-placed decor:
it is public map data like the grid, identical on every client, one registry row with its
own prompt block, intake and budget. The owner approved
the route for the Sorrowgate arch study ([sorrowgate-arch-study.md](sorrowgate-arch-study.md)
§7), accepted the arch's look on 17 December 2026, and shipped it on 23 December 2026
([#2265](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2265)). Every build draws it
under the prologue's look: in the tutorial, and as a still copy wherever the campaign board's
world draws Sorrowgate in detail. No other look draws a landmark until a written decision
here says so. Five rules hold one:

1. **Its state is the cells'.** Intact while every anchor cell is water, ruined once any is
   rock in the published grid. No mission schedule, timer, contact or occupancy switches it.
   A session whose first ground already holds the change draws the ruined state from its
   first frame. Every layer that stands the map's props stands it too, in the state its own
   cells give: the region's baseline from the literal, the session from the received ground
   ([world-map.md](world-map.md) §7.6).
2. **It stays local.** Both states stay inside the anchor cells and the one-cell ring a
   ground delta re-shades (gate 6), so a delta anywhere else never touches it.
3. **It is budgeted.** One instance, spent from the prop reservation after the fields and
   before the biome scatter, at its registry row's calls and triangles.
4. **The scatter makes room.** No scattered prop on open ground whose footprint meets the
   plan of the state drawn.
5. **It stays a prop.** The simulation never reads it, and it blocks, opens, hides and
   reveals nothing. A map names at most one until a second is approved.

Its light and motion are licensed only where [style-neon-noir.md](style-neon-noir.md#the-arch-studys-licence)
and [habitats-art-brief.md](habitats-art-brief.md#5-sorrowgate--the-city-nobody-lives-in) say so.

### 2. Intake is the gate, not a formality

No GLB enters `docs/concept-art/models/` without passing the **hull-intake** skill's bake
and its review: correct scale against `HULL_LENGTH_M`
(`packages/frontend/src/game/silhouettes.ts`), length on the X axis, and the four-question
consistency checklist in [asset-prompts-3d.md](asset-prompts-3d.md) — faction readable
from silhouette alone at RTS camera distance, glow matched to SIG band, near-black
background with a single hard cyan rim light, and a shape that still reads black-on-black
when running silent. The bake **fails a model with no emissive channel** — a glow-less
hull is a style bug, and only a deliberately dark hull earns the
`--allow-no-emissive` override.

Environment models pass the same gate in its env mode (`--category env`): scale against
the prop's registry `footprintM` instead of `HULL_LENGTH_M` (props have no bow, so no
length-on-X requirement — they stand at a random yaw, and a public landmark at its authored
one), triangle and material counts reported against the registry's budgets (≤ 2 materials,
and ≤ 4 on a public landmark by its Block 4b row; the per-prop triangle cap), and
the emissive rule **inverted** — a prop with any emissive channel fails unless its
world-light family ([style-neon-noir.md](style-neon-noir.md) "World light") licenses it,
because on the ground it is the *glowing* rock that is the style bug.

### 3. Glow encodes loudness — always

Emissive intensity is set from the unit's idle/cruise SIG in [units.md](units.md), per the
band table in [asset-prompts-3d.md](asset-prompts-3d.md): 0–15 SIG is nearly black with
navigation marks only; 61+ burns floodlit. This is a *rule of the world*, not a style
preference — a quiet unit that glows brightly is lying to the player about the Echo Layer,
exactly as a loud unit rendered dark is. Firing bursts may flare; the resting state must
match the number.

Tone mapping changes displayed surface highlights, never the glow: emissive light is added
after the tone-mapping curve, so a lamp keeps its faction hue and the strength its SIG band
set, up to the white (1.0) the canvas can show. **The lamp core** keeps the hue at that
ceiling. A lamp whose export rests past white in its brightest channel rests at white along
its faction hue instead, worked out after the palette recolour so that it holds in every
palette.
Each live state is that rest times the live-SIG factor, so a quieted lamp still dims by the
curve's own ratio, and a pixel a louder state drives past white is scaled down along its
hue rather than clipped channel by channel. A lamp resting under white keeps its resting
strength. One held at white has no headroom to flare, so its hull's flare reads on the
loudness collar ([ui-ux.md](ui-ux.md) §3.5).
`lampCoreRest` (`packages/frontend/src/game/glow.ts`) holds the rest and
`GLOW_AFTER_TONE_MAPPING` (`modelLighting.ts`) the pixel, which it scales for every
material it patches, glowing props included. Environment reflections are surface light,
never a substitute for SIG emission. The lamp halo
([art-direction.md](art-direction.md#lamp-halo--spec)) is the only pass that spreads lamp
light in the conn view, the development-only Dream Loop study apart, and its source holds
only own lamp-site splats, weighted zero through SIG **15** and linearly to full at 35,
times E(SIG)/E(35): its energy follows loudness, never a lamp's area or brightness, so no
reflected highlight enters and no brightness threshold plays a part. Compare quiet and loud own hulls under the shared rig before
accepting a lighting change:
`tools/render-stack/lamps.mjs` stages both and reads each lamp's strength and pixels.

The rule is measured, not eyeballed. On the shipped maps, **glow energy** is the sum of
`v / 255` over all emissive pixels (`v` = the max of R, G, B), per 1,000 hull-mask pixels
(albedo alpha > 16), at the record densities of gate 6. There is deliberately no
brightness cutoff in the metric: the renderer shows sub-cutoff light, and a cutoff makes
a large uniformly lit surface — a launch bay, a floodlit deck — impossible to calibrate,
because its energy would jump from everything to nothing at the cutoff instead of
dimming smoothly. The target curve is:

```text
E(SIG) = 0.45 × e^(SIG / 14)
```

anchored so the prototype roster lands at: SIG 6 → 0.7 · 12 → 1.1 · 18 → 1.6 ·
22 → 2.2 · 25 → 2.7 · 28 → 3.3 · 35 → 5.5 · 55 → 23 · 65 → 47.
`tools/hull-maps/build.mjs` normalises every emissive map's *intensity* onto this curve —
light *placement* stays the model's own, per the pipeline of record. A model whose lit
features are too small or dim to reach its target even at maximum gain (×64) fails
review: lit features must read as strips, bars or patches — sub-pixel dots vanish at
sprite scale, and no gain can bring them back.

This gate is scoped to units and structures — the things that have a SIG. Environment
props have none, so the curve has no meaning for them; their light is governed instead by
the world-light families and caps in [style-neon-noir.md](style-neon-noir.md), enforced
at intake by gate 2's inverted emissive rule. The two regimes must never blur: if a piece
of terrain glow starts encoding a number, it has become an instrument and belongs to the
HUD, not the ground.

At the High graphics quality this gate is unchanged where it matters: an own lamp keeps
its faction hue and the strength its SIG set, whatever passes run after it, and loudness
is still read from the lamp, its halo and the collar alone, but for the paint below that
dims with its lamps. What High releases is the sentence above that makes the halo the only
pass spreading light. Other passes may spread light there: world light in hues no faction
owns, and an own lamp's only as far as its SIG says, as the halo does
([art-direction.md](art-direction.md#two-layers-two-laws), limits 3 and 5).

**No navy's lamps mirror a light.** *The owner's calls: the Consortium's
([#2323](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2323)) and the Directorate's
([#2329](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2329)) on 24 December 2026, and the
Commune's and the Knights' ([#2333](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2333)) on
26 December. All four navies' built models match their trials on the named GPU, and the
owner accepted the last two on 27 December, on [its frames](screenshots/issue-2333/gpu/README.md).* A lamp is
glass over its light. At a roughness of 0.4 and under, flat glass mirrored
the rig's rim light from low over the water. So a hull running silent showed white panels, a glow no SIG
set, and a yard's lit lamps washed pale. The glass of every lamp, on a hull or a structure of any navy, is
at 0.9
([The Consortium's hull finish](asset-prompts-3d.md#the-consortiums-hull-finish--spec-2296),
[The Directorate's](asset-prompts-3d.md#the-directorates-hull-finish--spec-2248),
[The Commune's](asset-prompts-3d.md#the-communes-hull-finish--spec-2280),
[The Knights'](asset-prompts-3d.md#the-knights-hull-finish--spec-2255)). No plate and no glass on any
approved model is glossier than 0.74, where a flat face mirrors neither of the rig's lights from any side.

**One navy's paint dims with its lamps.** *The owner's call of 24 December 2026
([#2309](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2309)), accepted that evening on
the named GPU's frames.* The Consortium paints its working gear and its numbers in the lamps' own hue. A
lamp dims by how loud its hull is at rest, so on a loud hull gone silent the paint stood brighter
than the lamps beside it, and the hull did not look dark. Its lamps light its paint now. The paint
is whole at rest and at anything louder, so a ping adds nothing to it. Under rest it falls with the
lamps, and stops at the light its black plate has. No other plate changes with noise. An enemy's
model is drawn at rest, lamps and paint, since no enemy's SIG crosses the wire
([The Consortium's hull finish](asset-prompts-3d.md#the-consortiums-hull-finish--spec-2296)).

### 4. Palette discipline — hue belongs to the faction constant

Every colour on screen traces to a source of truth: faction palettes to the four-row table
in [art-direction.md](art-direction.md) (and the identity sheets in
[factions.md](factions.md)), UI chrome to the tokens in
[style-neon-noir.md](style-neon-noir.md). Models are dressed in one faction's palette for
generation, so their hue is **not shippable** — the bake takes the albedo's *luminance*
(this hull's panel, ridge and frill shading) and recolours it in the owning faction's
primary at load time. A finish authored pale wears less of that ink and neutral for the
rest, so a navy's alloy reads as metal: "Chroma falls as value rises" in
[asset-prompts-3d.md](asset-prompts-3d.md#chroma-falls-as-value-rises--spec-2151),
accepted on 17 December 2026 (#2151). A finish authored grey wears less of it again, by its
saturation, so plate reads as plate beside paint: "Grey plate wears less of the ink" in
[asset-prompts-3d.md](asset-prompts-3d.md#grey-plate-wears-less-of-the-ink--spec-2158),
accepted on 17 December 2026 (#2158). Never bake a faction hue into a shared shape asset, and never
introduce an unlisted hex value to make one sprite pop.

"Unlisted hex" means one that reaches a **pixel**, which a model's own material colours
never do — both renderers replace them, so the values an approved GLB carries are authoring
conveniences rather than palette entries. What they owe each other instead is consistency:
see "Block 2b — the derived palette" in [asset-prompts-3d.md](asset-prompts-3d.md), which
carries the registry and the one-name-one-value rule.

The glass of the HUD and the menus ([ui-ux.md](ui-ux.md) §12.5) is chrome and obeys the same
rule: its inks, tints and rim colours are the tables in
[style-neon-noir.md](style-neon-noir.md#navy-dress), and a hex the glass draws that is not
in them is unlisted. A tint never takes its navy's primary, which stays the hull's.

A texture on a model obeys the same rule. A navy's trim sheet
([art-direction.md](art-direction.md#uv-layout-and-trim-sheets--spec)) is one grey channel
attached at load that multiplies the recoloured ink, so it carries where a plate ends and
nothing of what colour it is; a sheet with a hue in it would reach a pixel, and is refused
for the reason a hex is.

**One navy's plate wears a second ink, and it is rust.** *Accepted on 24 December 2026
([#2296](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2296)). The call the owner picked
the look on said it moves this rule.* The Consortium's sheet is
[coats](art-direction.md#the-consortiums-coats): three shares a texel and still no hue, the light
a plate keeps, how far it has rusted and where its paint has worn off. The client mixes the
navy's four finishes from them in its palette's inks, the primary and `rust`. That ink is an entry
of the palette like the primary, and never the sheet's. It names no navy, so it stands 40 ΔE clear
of every other navy's inks, where two navies keep 30 from each other, and 15 clear of every world
light. The 40 is #2296's own number: the rust in the frame the owner picked, `#9A5A26`, stood 37.6
from the Directorate's red, and `#9F5914` stands 43.1. A palette with no room for it holds none, and
there the plate rusts in its primary (`packages/frontend/test/palette.test.ts`). A bare edge at High
shows the grey of the metal, which has no hue.

### 5. The Asymmetric Fidelity Law is a rendering gate

The player's own force renders at full fidelity. The enemy renders **only at the fidelity
their detection earned** — no more, and since #834, #1531 and #1539 no less: a Tier-1
return is a smudge, a Tier-2 a blurred blob, a Tier-3 a classified disc, and a Tier-4 hull
or structure track its roster model in the conn view, drawn only while the track is live,
with no outline about it in the overlay. A classified animal is
its species' shape in dots instead, denser at Tier 4, and below Tier 3 it is the same
smudge and blob as a hull ([map-visuals.md](map-visuals.md) §8).

The gate has **two rules**:

- **Below Tier 4, in every view.** The server attaches `kind` and `faction` no earlier than
  Tier 3, and `hp`/`heading` no earlier than Tier 4
  (`packages/backend/src/sim/systems/echoLayer.ts`, "Fields are attached strictly by
  tier"). A renderer that draws unearned detail has nothing real to draw it *from* — keep
  it that way. No debug path that renders a sprite for a sub-Track contact ships, ever.
  This is the server-authoritative rule in [tech-stack.md](tech-stack.md) wearing a
  renderer's clothes, and it is the half that is absolute.
- **The conn view holds live tracks and nothing else of the enemy.** Gate 6 spends its draw
  calls and triangles on the own force first. A live Tier-4 hull or structure
  track joins its template's instanced batch (`rosterBatches.ts`), so tracks of one kind
  and faction cost one draw per material together (gate 6, "A mixed fleet"), and nothing
  below Track, no ghost, no ordnance and no animal is handed over (#1531, #1539).
  `packages/frontend/test/rendererConnView.test.ts` asserts the canned scene holds exactly
  its live tracks, and that a ghosted or classified one leaves it.

The [free-water study](free-water-slice.md) §5 licenses public decorative
microfauna as environment props, never as a handover from the contact list, and
[map-visuals.md](map-visuals.md) §8 stands the same bodies on the skirmish maps at High
([#2367](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2367)). They
must be independent of hidden state and pass the normal model and prop budgets.
This is not permission to mesh a gameplay animal at any tier or to replace its tell.

**A live track, not a window.** Every contact decays on one twenty-second ghost clock
(`PERSISTENCE.GHOST_MARKER_DECAY_S`). The model, or the overlay sprite where no conn view
draws one, is drawn only while the track is live —
`PERSISTENCE.LIVE_TRACK_S`, two Echo passes — because a lit hull on a last-known position
claims a present tense the Echo Layer never granted ([ui-ux.md](ui-ux.md) §4). Once a hull
or structure track ghosts the world view draws nothing for it, and no flat outline rings a
track live or ghosted (#1993): a 2D stroke reads off the model it rings at a low camera.
`rendererConnView.test.ts` asserts both.

### 6. Performance: one world scene, on measured budgets

#### Two graphics qualities

*Decided by the owner in session on 11 November 2026
([art-direction.md](art-direction.md#two-layers-two-laws)). High was built behind its
setting a step at a time, from its first three steps accepted on 19 November 2026
([art-direction.md](art-direction.md#what-is-built-at-high) lists them). On 21 December
2026 the owner accepted the High slice whole and made High the default
([#2175](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2175)).*

This gate bounded one renderer by what it draws. It now bounds two, the second by what a
frame costs.

| Quality | What it is | Budget | Status |
| --- | --- | --- | --- |
| **Low** | The renderer on counted budgets, as this gate and [art-direction.md](art-direction.md) specify it | "Low: the counted budgets" below: at most 300 draw calls and 400,000 triangles a frame, pixel ratio capped at 1.5, and every reservation | Shipped, and a player's choice. The default until 21 December 2026. The 300 was 150 until 25 December 2026 ([#2319](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2319)) |
| **High** | The lit world layer | **Frame time.** At most **8 ms** of GPU time over every pass of the frame, at 1920 × 1080 and pixel ratio 1 on the named GPU, at the close, home, low and survey cameras, read queued and unpaced as "Abyss Render Stack increment" below reads it. The frame also holds the display's 16.7 ms interval at those cameras. Draw calls, triangles and render-target bytes are reported by the probe and not capped, save the free-water crater fixture's 950,000 triangles a frame (the carve-out under "Low: the counted budgets"; [free-water-slice.md](free-water-slice.md) §7) | Accepted whole on 21 December 2026, and the default since ([art-direction.md](art-direction.md#what-is-built-at-high)). The 8 ms is SPEC since step 1's frame. On 20 December 2026 the five cameras of the promotion run read 2.75 to 3.85 ms queued ([issue-2175](screenshots/issue-2175/README.md#the-searchlight-looks-promotion-run)). Step 1 read at most 2.8 ms on the named GPU, with the plate and hold passes it has since lost ([issue-1801](screenshots/issue-1801/README.md)) |

A count is a proxy for what a frame costs, and the cost itself is read now. On the named
GPU the free-water study's frame takes at most 2.07 ms of GPU time at its four stations,
queued or not, at pixel ratio 1 and 1.5
([issue-1752](screenshots/issue-1752/README.md#hardware)). That is an eighth of the
interval, at up to 547,936 triangles, which is past the 400,000 a shipped map is allowed.
Eight milliseconds is about half the interval. The rest is left to the overlay, the
browser's compositor and a weaker card.

- **High is a player's choice.** A Graphics quality control joins
  [ui-ux.md](ui-ux.md)'s Settings with High's first increment, since that list holds only
  what is wired. The default was Low until the owner accepted the High slice whole. Steps
  were accepted on the way and did not move it: four on 19 November 2026, one on
  24 November, two on 13 December, seven on 17 December and the searchlight look on
  20 December ([art-direction.md](art-direction.md#what-is-built-at-high)). On
  21 December 2026 the owner accepted the last two steps, the slice whole, and that the
  default moves ([#2175](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2175)). Since then High is the default, the
  control no longer names it as in development, and the hosted playtest build shows the
  control. A player who never chose takes the default. A Low stored before 21 December
  2026 cannot be told from the old default, so it turns to High; a High stored then, and
  a pick of either made since, is kept. Low stays the choice for a card
  that cannot hold High, and a display that fails High's check draws Low by itself.
- **High reaches every match.** That is every skirmish and solo map, the free-water crater
  the slice is judged in, and since
  [#2369](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2369) every campaign
  mission but the prologue's. The owner took those as built on 26 December 2026, the Rim and
  the Western Margin among them, which have few lights of their own and stand darkest. The
  prologue draws it too since
  [#2378](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2378), and the owner
  accepted it as built on 27 December 2026
  ([sorrowgate-arch-study.md](sorrowgate-arch-study.md#12-at-the-high-graphics-quality)). High
  is a session's: it comes on with the mission's ground and goes with it. The campaign board
  and the flights to and from a mission are a chart of the whole Rift, drawn as Low draws
  them at either quality ([world-map.md](world-map.md) §7.6). Until #2369 all eighteen of
  the campaign's placed maps drew Low, under a refusal that cited
  [#1683](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1683) and outlived it.
- **Low keeps its counts.** A frame-time ceiling at today's cost was the other reading of
  the decision. Counts are what Low's tests already hold, and the next line holds its
  cost.
- **Low does not move.** A High change shows Low's frames and readings unchanged at the
  same cameras, as its non-target control. A change to gate 4's recolour is one
  exception: Low, High and the chart's sprites share it
  ([Block 2b](asset-prompts-3d.md#block-2b--the-derived-palette-and-why-it-is-not-a-palette)),
  so it moves both qualities, says so in its pull request and owes no unchanged Low frame
  (the owner, 15 December 2026,
  [#2161](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2161)). A second is
  the owner's call of 28 December 2026: a hull beside a wall is drawn beside it at Low too, which
  had the fault as often ([art-direction.md](art-direction.md#camera--projection), #2453).
- **High is production code behind the setting**, not behind a development URL flag. The
  arch study stayed behind one until the owner shipped it (gate 1), and the free-water study
  still does, so it has reached no player.
- **The ceiling is a constant** in `packages/shared/src/constants.ts` from the first code
  that reads it, tagged as this table tags it: `HIGH_GRAPHICS.FRAME_GPU_MS`, which the
  probe reports beside each reading. Low's counts are `LOW_GRAPHICS` there since #2319, and
  the probe reports the frame's two the same way.

#### Low: the counted budgets

The conn view renders the world at runtime — the terrain heightfield and the player's
*own* roster models — inside the budgets the Phase-1 measurement pinned
([three-layer-ocean.md](three-layer-ocean.md)), as the berth ceiling and a mixed fleet restated
them (below):
**≤ 300 draw calls** and **≤ 400 k triangles** on screen (`mergeByMaterial` collapses each
model to one mesh per material, and every own model of one template draws as one
`InstancedMesh` per material, `rosterBatches.ts`),
pixel ratio capped at 1.5, and the `__perspectiveProbe` frame-cost telemetry is how the
number is checked rather than argued about. A frame that renders more than once is counted
whole: every pass's draw calls, triangles and GPU time sum, a full-screen draw is a call
toward the 300, a framebuffer blit is a listed pass, and render-target bytes include
renderbuffers.
three resets `renderer.info` on every `render()` by default, which would leave a probe the
last pass alone, so the conn view turns that off and resets it once at the top of each
frame: the probe's calls and triangles are the whole frame's, and its `passes` lists the
renders that made it. The own
force is geometry — at most forty berths of hulls (`BERTHS.CEILING`) and a base,
sampled below as a dozen structures — and so is a live Tier-4 track since #1531 (gate 5).
No other contact is, which is what keeps the
budget bounded. The offline bake (`tools/hull-maps/build.mjs`,
**4 px/m** units, **1.5 px/m** structures) remains a contract with `hullTextures.ts` and
`structureMaps.ts` (the maps carry no metadata; pixel size ÷ density *is* the metre
extent): it is the loading
fallback and the scope's language, and a change must land in both places at once.
Per-frame relighting of whole rosters and densities that push a structure out of its
memory class are still regressions, and anything drawn per tick is on the 60 Hz budget
([tech-stack.md](tech-stack.md)).

Environment props spend from the same two budgets, on a stated reservation: roughly
**30 draw calls and 120 k triangles** for the whole prop layer, the resource fields' ore
inside it since #1555 (it was 105 k, which Ventfront Divide's scatter alone filled to
101 k), achieved by instancing
(one `InstancedMesh` per prop type per material — instance count never adds draw calls)
under a registry-level instance cap, the `VENT_EMBER_CAP` pattern applied to geometry.
The probe reports the layer separately (`props` / `propTris`) so a prop regression is a
number, not an impression, and a test sums the registry's worst case over the shipped
maps so the reservation cannot be exceeded by accretion. Terrain never rebuilds
per frame: props rebuild only when the ground does.

The arch study's landmark (gate 1, [#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637))
spends inside that reservation and adds no budget of its own. It is one instance at four
draw calls standing, one a material, and at most 12,000 triangles in either state. The
prologue's look already stands 50,356 prop triangles after the collapse, so the layer
reaches 62,356 of 120,000. Its silt sift is one more `Points` of at most 256 motes, moved
in its vertex shader as the vent steam is. At Low the collapse adds no draw:
its debris is the ruined state's own parts, inside its four calls. At High the arch's own
stones are three calls more for 4 s, 4,186 triangles
([#2435](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2435)). While the rock
comes up behind them, for 5.1 s at most, a frame writes the vertices and the pixels that
differ between two grounds already built, and rebuilds neither. The dust
([#2429](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2429)) is one
instanced draw of at most 384 puffs into the scatter pass, for 20.5 s, whose cost is the
pixels it covers. High's frame time bounds it, read with the dust held at its densest.
The lamp pools cost no call, no triangle and no target: a few instructions on the
landmark's own fragments, read as GPU
time at the study's close station with the pools on and off. The refinement's court bounce
and distance grade ([sorrowgate-arch-study.md](sorrowgate-arch-study.md) §11) are fragment
work of the same kind, the grade on every terrain and prop fragment of the prologue's look,
read as GPU time with each on and off, the grade at the low and survey stations.

A map's marked kelp beds spend inside the reservation at Low, 14 kelp clusters in a 400 m
bed, and the open kelp of a map that marks any keeps a fifth of its scatter, none of it
inside one. So
Ventfront Divide, the tightest map, stands 117,235 of the 120,000 with its six beds grown,
where it stood 115,802 with them bare. The dead works, wreck and growths people left there
([environments.md](environments.md) "Where they stand") are 5,607 of it, paid for by a
quarter of the vein's boulders and a sixth of the trench's spires. High stands the crater's kelp stands in them
beside the clusters, 13 in a 400 m bed and at most 28 in a wider one, outside the
reservation, which is Low's: what High alone stands is bounded by the frame's 8 ms. So are a
skirmish map's decorative animals ([map-visuals.md](map-visuals.md) §8), which stand at High
alone and are drawn only as far as each reads, and what stands at a wall's foot (gate 1): 464
growths and 90,944 triangles in the Kelp Labyrinth, and 292 growths, 99 chimneys and 100,198
triangles in the Ventfront Divide.

On 26 December 2026 no view of nine shipped maps passed 5.53 ms of that 8 on the named GPU, at up
to 1,083,439 triangles a frame ([issue-2366](screenshots/issue-2366/gpu/README.md)). The animals'
price was the processor's: it placed every lantern's points again each frame, 5 ms of it on the
three skirmish maps, and the four cameras lost the display's interval in 44 of 2,910 frames.

The free-water slice's crater fixture is the one carve-out from this reservation and from
the frame's 400,000, by the owner's decision on #1712 (2 November 2026): a development
slice for map design patterns, it spends up to 720,000 triangles a frame and 600,000 on
props and decorative life, fifty-six kelp stands of 9,000 among them
([free-water-slice.md](free-water-slice.md) §7); shipped maps keep this gate's 400,000 and
120,000. The crater's 720,000 and 600,000 are the Low quality's. At the High quality the
same fixture may spend 950,000 triangles a frame, by the owner's decision in session on
29 November 2026 (#1928), raised from the 900,000 of 20 November 2026 (#1856), and what
High alone stands has no reservation of its own. That
is the one count capped at High, and the 8 ms still binds it.

The probe reports the
landmark, its triangles and both mote counts on their own, as it reports the props.

The water ([art-direction.md](art-direction.md), "Reading the Water") spends **two draw
calls and no triangles**, and its largest term spends neither. The depth-graded fog is a
patch on three.js's global fog shader chunks, so it rides materials that were already
compiled and going to be drawn: a few instructions per fragment, no pass, no overlay
geometry, no second draw of anything. The backdrop is one screen-filling pair of triangles
that replaces a clear, and the marine snow is one `Points` cloud whose wrap, sink, fade and
sizing all happen in its vertex shader — three uniform writes a frame rather than three
thousand, which keeps it off the CPU half of the frame as well as this one. The Ventfront
measurement across the pitch band is 41–54 calls and 143–148 k triangles (#836), against
34–52 before it. A water term that grew a render target, or that re-shaded the scene in a
second pass, would be the regression.

The acoustic veil ([ui-ux.md](ui-ux.md) §4.5) is on this budget by costing nothing on it.
The ground is already one unlit mesh carrying a baked map, so the veil rides it as a
**vertex colour** and the props as an instance colour — no pass, no overlay geometry, no
second draw of the seabed. It is written on the 5 Hz Echo tick rather than per frame,
because where the fleet's ears are is a 5 Hz fact; and with the setting at 0 the writing
stops after the one pass that puts the colour back. A veil that grew a render target, or
that re-shaded the ground per frame, would be the regression — and a veil used as a
*reason to draw less* would be a worse one: the ground under it still exists, still
raycasts, and still gets its props.

Own ordnance is instanced the same way (`ordnanceLayer.ts`, [art-direction.md](art-direction.md)
"Own ordnance is geometry too"): one body and one lamp mesh per kind, one line object
for every torpedo's trail and one fixed pool of points for every launch's bubbles — ten
draw calls at most for any number of shots, none for a kind with nothing in the water —
sharing the fleet's depth cues, and reported by the
probe as `ordnance`.

Own hulls' wakes are one `Points` for the whole fleet (`hullWake.ts`, #1508): a fixed ring
of 480 bubbles, written in place. A hull keeps at most twelve alive, so the ring holds the
whole 40-berth ceiling running flat out without overwriting a live one. That is one draw
call however many hulls are moving and none once the last bubble fades, and the probe
reports the live bubbles as `wakeBubbles`.

A hit on an own hull or structure is one more `Points` (`hullHit.ts`, #1510): a fixed ring
of 384 particles, sixteen full hits' worth, a full ring overwriting its oldest. That is
one draw call for any number of hits and none once the last spray fades. The lamp flash
costs no draw: it rides the gate-3 glow attribute the hull already writes. The probe
reports live hits as `hits` and their particles as `hitParticles`.

At High a lost own hull or building is drawn 2.2 s more (`hullWreck.ts`, #2259), from a wreck
batch of its template: copies of that template's materials that discard by a hash, and one more
instanced attribute for how much of each is left. Any number of wrecks of one kind cost that
kind's calls once more, and nothing once the last is gone. The copies need programs of their
own, which they share among themselves and across kinds as the living's materials do: a
Caisson's seven copies draw with three. A kind's wreck batch is built with its first living
model, empty and undrawn, and kept while the kind is: its programs link in the hold that
links the kind's own (#1495), each asked for on the layer its pass draws, and no loss builds
a material or links a program. Where the driver cannot link off the frame, a loss links in
its frame those no wreck has drawn with yet, three for a match's first Caisson, as that
kind's first model linked its own. The lamps cost no draw, as a hit's
flash costs none, and the bubbles join the hit's ring: one 60 ms, 30 a wreck. Low draws none of
it and builds none. The probe reports `wrecks`, where the last loss was as `lossAt` at either
quality, and the programs the renderer holds as `programs`.

An own gun's shot is one more `Points` (`gunFire.ts`, #1511): a fixed ring of 544
particles, sixteen shots' flash and pressure ring, a full ring overwriting its oldest.
That is one draw call for any number of guns and none once the last ring fades. A siege
hull's recoil costs no draw: it moves the hull the view already places. The probe reports
`shots` fired, their live `shotParticles`, and the hulls still `recoiling`.

At High an own mine or depth charge going off (`ownBlast.ts`, #2512) is three draws for any
number of blasts: its silt and its milk of fine gas in the scatter pass, and its bubbles,
1,500 a blast, on the canvas. Each shape is built once, and an instance reads its own blast's
slot of one set of uniforms, so a blast writes no buffer. Eighteen are drawn at once, as many as
the mines the Commune may hold armed, the most of any navy (`mineCapFor`), and past that the
oldest goes. Its light is in the
composite, by a second program there and a second for the bloom's threshold, drawn only while
a blast in view gives light, 2.8 s at the most: a frame without one is drawn by the programs
it always was. Every program is asked for with the scene's own (#1495), so where the driver
links off the frame the first blast of a match links none. The composite's two are not waited
for, and until both are linked a blast is drawn without its light. Low draws none of it. What it costs at High is owed to the named
GPU ([#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637)). The probe
reports the blasts still drawn as `blasts`, and where the last went off as `blastAt`.

An own harvester's silt plume is one more `Points` (`siltPlume.ts`, #1512): a fixed ring of
960 motes, twenty-four for each of the 40 berths, so a berth list of harvesters all on
Overburden fits it. That is one draw call for every plume and none once the last mote
settles. The probe reports the live motes as `plumeMotes`.

The vent chimneys' steam is one more `Points` (`ventPlume.ts`, #1514): fourteen puffs for
every chimney standing, written once per terrain rebuild. The climb, the fade and the swim
are in the vertex shader, so a frame writes two uniforms a plume and no buffer; the veil's
shade rewrites its own attribute when it moves (#1536). That is one draw call for every
chimney on the session's map, plus one for each drawn detail region that stands a
chimney, as each region's props cost their own draws. The probe reports the session's
columns as `ventPlumes` and the detail regions' as `detailVentPlumes`. At High the
session's chimneys breathe lit smoke in that draw's place (`ventSmoke.ts`, #1837, and
every map since #1853): one `Points` of the world pass, thirty puffs a chimney, written
once per terrain rebuild, one uniform a frame. The probe counts either as `ventPlumes`.

A hit on a live enemy track (`trackHit.ts`, #1517) is drawn on the chart, not in the
conn view, into the `Graphics` the contact already owns: no display object of its own, at
most 24 dots and one disc per struck track while it lives, and nothing once it is spent.

The fleet's depth cues follow the same rule (#434). Every own hull hangs over a ground
shadow on a plumb line — the cue that makes the water column readable — and each used to
be its own line and its own disc: two draw calls per hull, ninety-six at the berth
ceiling, against the one hundred and fifty the whole frame had then. They are one
`LineSegments` and one `InstancedMesh` now (`depthCues.ts`), two draw calls for the
whole fleet, updated in place from wherever the hull is drawn; the probe's `drawCalls`
is where the difference shows. At High every own shadow is one more call
(`groundShadows.ts`, #2216): 128 triangles a tile of ground, in the crater one to four
tiles a hull near true scale and 7 for each of the opening fleet at the survey, 1 MB for
the models' plans and 5 bytes for each vertex of the ground: its height, and which way its
square is split. With the
sources a clad fragment reads, #2216 costs at most 0.1 ms of queued GPU time on the named
GPU, and its worst camera reads 3.44 ms against the 8
([issue-2216](screenshots/issue-2216/README.md#gate-6)). And a ground delta no longer
rebuilds the world: a
collapsed span moves the vertices within a cell of itself and re-shades those cells
and a ring on the seabed canvas the join baked, on the seed and the depth ramp the join
set — so the arch falls and nothing else on the map re-textures.

**The berth ceiling** ([#1027](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1027)).
The force once budgeted was five hulls; a commander may hold forty berths, and drawn one by
one a hull cost a call per material, up to six a berth in three navies. Read on the named GPU at
`capture.mjs`'s four cameras on Ventfront, where the opening is 63–64 calls and 151 k
triangles ([issue-1027](screenshots/issue-1027/README.md)): forty Beacons and the four
structures that grant the ceiling read 290–292 calls and 292 k triangles; with a dozen
structures, 336 calls and 314 k; and Pelagia's heaviest hulls, twenty Abyssal Submersibles,
with a sample dozen structures, 200 calls and 382 k triangles. The **400 k** is that last
frame with the prop layer at its full reservation, 387 k, and margin: instancing cannot
touch a drawn triangle, so the force's triangles are budgeted rather than engineered away.
The dozen is a sample because nothing caps what a base builds. A base heavier in Foundries
or Slipways can exceed the 400 k (a Bastion and eleven Pelagia Foundries count to about 457 k
with those hulls), and that edge is recorded, not budgeted; the probe is the check. The calls
stood at the 150 of the day, and the ceiling came back inside them: since every own model of
one template, its kind, navy, look and palette, draws as one `InstancedMesh` per material
([#1079](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1079)), the forty
Beacons and a dozen structures read 80 calls at the home, low and survey cameras and 63 at
close, against 336 and 242 drawn one by one. Those are SwiftShader's counts, which for the
uninstanced frame matched the named GPU's call for call and triangle for triangle
([issue-1079](screenshots/issue-1079/README.md)). Each hull keeps its own gate-3 factor as a
per-instance attribute on lamps its kind shares. A template is culled by one sphere round
all of its instances, so a camera that frames part of the force draws triangles it used to
cull, 308 k at close against 263 k, and never more than the whole force on screen, which is
the frame the 400 k budgets. The breach cost the CPU rather than the GPU: against the
opening, queued GPU time rose 0.05–0.17 ms, `avgConnMs` 1.1–1.5 ms, and the unqueued
bracket, the handover, 3.8–4.7 ms, at ratio 1 and 1.5. Those times are the uninstanced
frame's, and the forty-berth frame has not been timed instanced. The opening has
([#1114](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1114)): instanced, it
read 0.12–0.22 ms over the uninstanced frame at every camera at ratio 1.5, all of it canvas
pass where the close camera was split by pass, for re-uploading every part's buffer for every
hull every frame. A batch now uploads a slot only when it changes, and its parts at one
transform share one buffer, which took 0.06–0.19 ms back on Ventfront
([issue-1114](screenshots/issue-1114/README.md)). `capture.mjs` logs a breach instead of
failing on it with `OVER_BUDGET=record`.

**A mixed fleet** ([#2319](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2319)).
Forty Beacons are one kind, and since #1079 the calls follow the kinds: one for each finish of
each kind of hull and structure in the frame, the player's or a live track's, however many there
are of it. So a fleet of many kinds asks more than the ceiling's did. Each navy's whole force was
read at Low on Ventfront, one of every hull it can have and Harvesters up to the forty berths
([issue-2319](screenshots/issue-2319/README.md)):

| The force | Calls, at most | Triangles, at most |
| --- | ---: | ---: |
| The Consortium's, the dearest in calls, beside the opening's two yards | 152 | 226 k |
| The same beside a dozen structures, all eight kinds | 191 | 254 k |
| The same, with 15 kinds of the Knights' hulls tracked | 271 | 267 k |
| The Commune's, the dearest in triangles, beside a dozen structures | 179 | 364 k |
| The same, with the Consortium's 16 kinds of hull tracked | 276 | 420 k |

It does not take a mixed fleet. In eight matches between four computer commanders, 14 of the 32
seats would have passed 150 at some moment, up to 192. Their own models asked 78 at most, and the
enemies they tracked took them past it. So on 25 December 2026 the owner raised Low's calls from
150 to **300**. By those readings a frame's parts add up to 300, each at its highest: 147 for one
navy's own models, 49 for the map, the water, the marks, the halo and a Harvester at work, 12 for a
fight, and 92 for the most enemy kinds a seat tracked at once. A site under construction is two
more, and nothing caps what a seat tracks: three whole enemy navies would ask up to 410. Both are
recorded, not budgeted. No frame read has every part at its highest, and the dearest is the table's
276. The named GPU draws that one in 9.6 to 11.2 ms, unpaced, and the opening in 4.4 to 6.6. The calls
cost the CPU, about 0.025 ms each, and the GPU's own time moves by 0.1 ms
([the run](screenshots/issue-2319/README.md#on-the-gtx-1070)).

The triangles' limit did not move, and the table's last row passes it, with one of each of the
Consortium's hulls in sight of the Commune's whole force. No seat of the eight matches came near, at
308 k at most, so that edge is recorded beside the heavy base's above.

**One navy's own models may ask 160 of the 300:** every hull it can have, the craft its carrier
flies and its eight kinds of structure, a call a finish. The dearest navy asked 147 when this was
set, so there is room for one more look the size of the Knights' cut, which took theirs from 119 to
128. `lowBudget.test.mjs` adds each navy's up from the committed files, so a look that takes a navy
past its share fails there and not in a match. The share holds a look and not a frame: at the full
160 the parts above would add up to 313, and the probe is what holds a frame.

A classified animal drawn as stipple ([map-visuals.md](map-visuals.md) §8) is overlay
ink, not conn geometry: it spends no draw call and no triangle here, it is priced in
milliseconds with the rest of the overlay, and nothing about it is tessellated per frame.

#### The wall-clock half: the review drive

Both budgets above are **counted geometry**, and counted geometry has been honest about
the GL pass and silent about the rest of the shipped frame. Since the Phase-5 switch the
frame is composited from two painters — the three.js world, and a transparent Pixi overlay
that re-projects every ring vertex, symbol and route through the same camera on the CPU —
and the second one spends no draw calls and no triangles. It is priced in milliseconds or
not at all. The floor that pricing protects is a desktop's: #974 made the desktop the required
target, and since #1132 the client is keyboard and mouse only.

So the probe reports the frame three ways, per **station**:

| Reading | What it is |
| --- | --- |
| `avgFrameMs` / `worstFrameMs` | The interval between shipped frames — what a player feels |
| `avgConnMs` / `worstConnMs` | Time inside the conn view's `renderFrame`: entity sync and the GL submit |
| `worstConn` | That worst frame by section, and the programs, textures and geometries added since the frame before it (#2150). `setup` is the camera, the water's reach and the embers; `decor` the environment's tick, High's lights included; `scene` the entities, water, detail and the wait on linking programs, where a held frame ends; `prep` the lamp marks, High's lanterns and beams, and a queued load; `cast` the beams' shadow tiles; `world` the scene's render, at High the world layer, composite and canvas pass; then `halo` and `split` |
| `avgOverlayMs` / `worstOverlayMs` | Time inside the overlay's `draw`: the projection and re-issue of every mark |

The two halves do not sum to the interval and are not meant to — the gap is Pixi's own
rasterisation, the browser's compositing, and whatever idle a frame finished early enough
to have. They are separate because every remedy this gate would reach for (quantising ring
redraws to the 5 Hz sonar grid, dropping `CIRCLE_SEGMENTS` at far zoom, culling marks
against the ground quad before projecting) acts on the overlay half alone. A single number
would be real and still could not choose among them.

A **station** is a held view, and it is a hard boundary rather than a moment:
`window.__perspectiveStation('<label>')` zeroes all three series and returns the reading of
the station it just closed, so a worst case never survives into the station after it and an
average never blends the station before it. The reading carries `stationFrames` and
`avgFrames` for exactly this reason — the average runs on a 240-frame window, which is four
seconds at 60 fps and twelve on a floor that manages twenty, so an average taken from a
station shorter than its window is its tail rather than the whole of it, and the two counts
say which happened rather than leaving it to be assumed.

The drive is five stations, chosen because each loads a different part of the frame:

| Station | What it loads |
| --- | --- |
| `base` | The opening view. The floor every other station is read against |
| `marquee` | The fleet selected: a signature ring per hull, conforming to the terrain |
| `ping-preview` | Alt held — two more projected rings, round the hull P pings from (#1330) |
| `survey-zoom` | Dollied out, where `CIRCLE_SEGMENTS` is spent on rings a few pixels across |
| `fight` | Own ordnance in the water and hulls under orders, so the force layer is on the frame cadence rather than held by its layer stamps |

`.claude/skills/run-game/scripts/stations.mjs` walks all five and prints the table
(`drive.mjs --steps`, `STATION_SECONDS` to lengthen the dwell). Where Playwright will not
run, `.claude/skills/run-game/scripts/stations-console.js` is the same five as a paste into
the page's own console, and it reads the same two calls.

**None of the figures in the Phase-1/2/5 records are candidates.** Every one of them was
taken under SwiftShader in a container, which is the software rasteriser rather than the
scene: the container's composited frame runs ~170 ms while the two CPU halves it contains
total under 3 ms, so what those figures measured was almost entirely the thing that will
not be there on a GPU.

The first real-GPU reading (#286) is a desktop: a GTX 1070 through ANGLE/Direct3D 11 and an
i7-6700K, Edge driven headed by `stations.mjs` at 1440×900 on a 60 Hz display, eight seconds
a station, against the dev build with the server on the same machine:

| Station | fps | Frame avg / worst ms | Conn avg / worst ms | Overlay avg / worst ms | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `base` | 57.0 | 17.55 / 24.8 | 0.62 / 1.3 | 1.39 / 2.7 | 42 | 140,920 |
| `marquee` | 57.1 | 17.52 / 24.6 | 0.59 / 1.0 | 1.58 / 2.6 | 42 | 140,920 |
| `ping-preview` | 57.1 | 17.53 / 23.7 | 0.63 / 1.3 | 1.68 / 3.1 | 42 | 140,920 |
| `survey-zoom` | 57.0 | 17.52 / 24.6 | 0.62 / 1.0 | 1.64 / 2.5 | 42 | 140,920 |
| `fight` | 57.0 | 17.54 / 25.5 | 0.68 / 1.3 | 1.74 / 3.0 | 44 | 141,208 |

The `ping-preview` row predates #1330: Alt then ringed every selected hull, where it now rings
one.

What it says: both painters together spend **under 2.5 ms on average** at every station,
and their worst cases sum to under 4.5 ms, against a 16.7 ms display interval. The overlay
is the larger half, as expected, and it grows from `base` to `fight` by a third of a
millisecond. On this floor the frame is paced by the display rather than spent by the
scene, so no remedy on the list above is demanded, and none lands.

One reading does not come from the scene, and it is recorded rather than explained away.
Two drives on the same machine the same hour held **60.0 fps** at every station with the
same two halves, and two later drives held ~57. A shortfall that is identical at the idle
`base` and the loaded `fight`, while neither half moves, is frame pacing on the machine
rather than cost in the frame. The split is what makes that distinction possible.

The same drive found a fault in the instrument itself. The probe used to drop any interval
over 500 ms as a hidden tab, and a three-second stall in plain view was reported as a
station whose worst frame was 17.7 ms. It now drops an interval only when the page actually
went hidden, and [invariants.md](invariants.md) lists that as the conn probe's rule.

**There is no Termux row, and none is owed.** #974 retired the phone as an acceptance
target and #1132 retired it as a platform, so the desktop frame this gate bounds is the floor.

#### Abyss Render Stack increment

The [shared lighting rig](art-direction.md#shared-model-lighting--abyss-render-stack)
adds **zero steady-state draw calls or triangles**. ACES and environment sampling run
in existing material shaders; the PMREM bake does spend one-time GPU work at mount.
Retain one filtered environment target below **1 MiB** per view and release the source
texture, generator scratch and target at their respective lifecycle boundaries.
Report material cost on the named GPU: zero extra draws does not mean zero GPU time. A
container has no GPU, so since 2 December 2026 the report is owed on one collective issue,
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637) until it closes,
then the open issue labelled `gpu-runs`, and the change merges without it. That report is
the conn view's GPU time over every pass of its frame (the canvas render, the
lamp halo's passes while it draws, and the chromatic split's), from a timer query (`EXT_disjoint_timer_query_webgl2`,
which Edge exposes on the named GPU). It is read before and after the change at pixel ratio
1 and 1.5: at the close, home, low (12°) and survey cameras of
`tools/render-stack/capture.mjs` on Ventfront and Sorrowgate, and at the fight station of
`stations.mjs` on Ventfront, which `tools/render-stack/halo-cost.mjs` stages the same way and
reads queued. It is read with the frame unpaced, vsync and the frame-rate
limit off (`UNPACED=1` in `drive.mjs`): paced at 60 fps the named GPU idled at 139–405 MHz
against 1,771 MHz unpaced, and Ventfront's home frame read 2.0 ms paced against 0.5 ms
unpaced, and less at pixel ratio 1.5 than at 1
([issue-1001](screenshots/issue-1001/README.md)). A software rasteriser's time is no
reading.
It is read **queued**, behind a fixed GPU load the frame does not draw
(`packages/frontend/src/game/gpuQueueLoad.ts`). A timer query counts from the GPU reaching
its begin to reaching its end, waiting included, and unpaced the named GPU runs the conn
frame faster than the browser's GPU process hands it over. At ratio 1, in one bracket,
Ventfront's canvas pass read 0.46–0.61 ms and the lamp halo 0.83–1.71 ms more; queued, they
read 0.26–0.39 and 0.25–0.28 ms, and the halo's passes the same within 0.01 ms at every
camera ([issue-1001](screenshots/issue-1001/README.md), "Queued"). The load is none of the
frame's calls, triangles, passes or GPU time. On average it must outlast the frame's
unqueued bracket to have queued it, which `capture.mjs` and `halo-cost.mjs` assert; a
single frame whose handover outlasts the load reads high, never low. The unqueued bracket
is still reported beside it, and `stations.mjs` reads it alone. What it adds is the handover, CPU time in the
browser's GPU process that no line here bounds.
`__perspectiveProbe` reports it as `avgGpuMs` and `worstGpuMs` in a development build,
with `gpuTimer` saying why a reading is absent, and `pixelRatio` and `drawingBuffer`
saying what was shaded ([#1001](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1001)).
`__perspectiveGpuQueue(steps)` sets the load, and `gpuQueue` reports what it took.
`__perspectiveGpuSplit(true)` times each pass in a query of its own as well, as `gpuParts`.
While the load is drawn the GPU falls behind the page, and the backlog stalls frames after
the load goes off: 372–613 ms at Low on the named GPU in #2167's held run, and up to
1,018 ms in `capture.mjs`'s committed runs. The stall lands in frame and CPU time, not GPU
time ([issue-1637](screenshots/issue-1637/gpu/README.md), #2168). So a drive that reads
frame or CPU time takes its queued readings after every unqueued one, as `capture.mjs`,
`two-seat.mjs` and `issue-1928/frames.mjs` do. `issue-1683/gpu.mjs` and `issue-1674/gpu.mjs`
run against the mission clock instead, so each holds a window of its own after the load goes
off. `halo-cost.mjs`, `split-cost.mjs`, `issue-1083/fight.mjs` and `issue-1463/world.mjs`
still read conn or frame time within seconds of it, so their GPU time is the reading to trust
(#2168).

Gate 3's lamp core is allocated nothing: no pass, draw call, triangle or render-target byte.
A baked occlusion map ([art-direction.md](art-direction.md#bevels-and-baked-occlusion--spec)) is allocated no pass, call or
triangle either: a texture on materials the frame already draws, at most 512² a model,
1.33 MiB as three uploads a PNG with its mipmaps, and only on the models a script bakes. A
trim sheet ([art-direction.md](art-direction.md#uv-layout-and-trim-sheets--spec)) is allocated
the same and no more, once a **navy** rather than once a model: 512², or as many texels in
another shape as the Commune's 256 × 1,024 are, and 1.33 MiB for each navy with a sheet whose
models have loaded, resident for the page's lifetime and shared by
every laid-out material of that navy, and nothing for a model whose script passes no `trim`.
The Consortium's coats take more (#2296): one texture a finish, four at
512 × 1,024 and **10.67 MiB** for each palette the page has drawn in, mixed on the CPU from one
file as the first of its models loads, a finish at a time. One texture mixed in the shader would be
2.67, and would be mixed again for every fragment. The programs they draw with take a line each, at
Low too, for the paint a hull's lamps light (#2309): no texture, tap, pass or draw, and no upload that
the lamps did not already ask for.
Nor are the vignette and the sway
([#1003](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1003)): the browser
composites the one, and the other moves a camera the frame already draws through.

A navy's surface ([art-direction.md](art-direction.md#a-navys-surface)) is High's alone and
is not capped, as no High texture is. It is reported here: one image a navy material, and
a second for the flank of a pattern that draws along its own centreline. The Commune's
hull skin is two at 512² and its other three one each at 256², **3.67 MiB** as three
uploads them with their mipmaps, once the navy's models have loaded at High. The
Directorate's is one at 512² for both its shells, **1.33 MiB** (#2248). It
adds three taps a clad fragment, and the paler vein the Commune's skin draws is read off the
same three (#2280). They are read against the 8 ms on the named GPU: the
Directorate's cost 0.05 ms at most, and its dearest camera reads 2.78
([issue-2248](screenshots/issue-2248/step-1/README.md#on-the-gtx-1070)). Its lapped shapes
(#2248 step 2) cost nothing that shows over the runs' spread, and leave the
dearest there ([step 2](screenshots/issue-2248/step-2/README.md#on-the-gtx-1070)).

An own model's cladding in the world pass
([art-direction.md](art-direction.md#a-model-in-the-worlds-light)) adds no pass and no
target. The world's light is two taps a clad
fragment, read against the 8 ms on the named GPU. A model draws from a High
template of its own for every navy, so a hull drawn at both qualities on one page holds
its vertices twice.

The Knights' surface is one image at 512², **1.33 MiB**
([#2255](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2255)), at the same three
taps. Their ground edge is no image and no tap: four distances a vertex, on a High template
whose alloy and crystal share no vertex, and a few sums a fragment. Both add no draw and no
triangle, and on the named GPU they cost nothing that shows over the runs' spread
([issue-2255](screenshots/issue-2255/step-1/README.md#on-the-gtx-1070)). Their eight yards wear both
since #2258, at no cost that shows either, and the opening base's dearest camera reads
2.65 ([issue-2258](screenshots/issue-2258/step-1/README.md#on-the-gtx-1070)). The Directorate's eight
wear its ribs since the same issue: about 0.04 ms at the opening base's dearest camera,
which reads 2.79 ([step 2](screenshots/issue-2258/step-2/README.md#on-the-gtx-1070)).

The Commune's finish, hulls and yards (#2280), costs nothing that shows over the
runs' spread on that GPU, and its dearest camera reads 2.54
([issue-2280](screenshots/issue-2280/step-1/README.md#on-the-gtx-1070)).

The Consortium's surface (#2296) is one image at 512² for its four finishes,
**1.33 MiB**, at the same three taps. Its worn edge is the Knights' line with a noise over it: the
same four distances a vertex, and two sums of noise a fragment. On the named GPU the finish costs
0.1 ms at most ([step 1](screenshots/issue-2296/step-1/README.md#on-the-gtx-1070)) and the paint
that dims with the lamps 0.03, and its dearest camera reads 2.95
([step 2](screenshots/issue-2296/step-2/README.md#on-the-gtx-1070)).

An own hull's searchlight
([art-direction.md](art-direction.md#an-own-hulls-searchlight)) adds no pass, target or
camera. It adds one instanced draw to the scatter pass, a quad a beam and six at most,
and one texture, the ground's heights at 16 pixels a cell in half-floats: 131,072 bytes
for the crater's 16 × 16 cells. Its cost is fragments: a lit ground fragment inside a
cone reads those heights twelve times a beam, and a sight line through a cone sixteen
steps of four reads. On the named GPU, at the searchlight look's promotion, five High
cameras with three beams read 2.75 to 3.85 ms queued, against the 8 ms
([issue-2175](screenshots/issue-2175/README.md#the-searchlight-looks-promotion-run)).

A hull throws one beam ([art-direction.md](art-direction.md#a-beam-from-each-lamp)), so
the crater's fleet at rest draws two. From #1845 to 18 December 2026 a class threw up to
four, and that fleet four: no pass, target, texture or draw more, and still six at most.
Every beam costs its cone's fragments and 36,000 vertices of snow.
[issue-1845](screenshots/issue-1845/README.md) reads those fuller frames against the 8 ms
on the named GPU, and one beam a hull draws no more than they did.

A hull's shadow on a hull ([art-direction.md](art-direction.md#a-hulls-shadow-on-a-hull))
adds a pass a beam, six at most, before the world pass, and one target: six tiles 512
pixels square, 1,536 × 1,024 in two half-floats a pixel, with a depth buffer. A pass
draws the cladding of each kind of own model with one in its lamp's cone, a call per
material per kind. A thrower stands in its own beam, hull or yard, so its kind is drawn too.
So a frame's calls and triangles climb with the hulls
and structures that stand in its beams. Standing props use these same passes (#1927):
only instances touching a beam's view are submitted, not their whole forest.
The crater's frame counts them against its
950,000 ([free-water-slice.md](free-water-slice.md) §7). A view that leaves High lets the
target go. A lit surface in a cone
then reads its tile five times a beam, and a point in the water or a mote once.
[issue-1928](screenshots/issue-1928/README.md) reads it against the 8 ms on the named
GPU.

The snow in a beam ([art-direction.md](art-direction.md#snow-in-a-beam)) adds no pass,
target or texture. It adds one instanced draw of points to the world pass, an instance a
beam: 36,000 vertices a beam and 216,000 at six. A vertex in no beam is sent off the clip
volume, and one in a beam reads the ground's heights four times. A lit mote is a blended
disc, 1.5 pixels across from the far cameras and up to 5 at the Close camera's 450 m.
That is read against the 8 ms on the named GPU and is not yet.

**Lamp halo** ([art-direction.md](art-direction.md#lamp-halo--spec), on by default:
the Lamp halos toggle in Settings turns it off, and a development switch drives captures). With Lamp halos off it spends no pass, call, triangle or target. The one cost it
keeps is the canvas's stencil, which the canvas always asks for so the setting stays live
mid-match: a context buffer, likely no extra memory on ANGLE/D3D11, where the 24-bit depth
is stored with a stencil either way, and up to 1 byte per sample elsewhere. On, it runs
after the canvas render, inside the same GPU-timer bracket, and only while some own
entity draws a splat.

- **Passes.** One blit of the canvas depth, depth bit only, into a drawing-buffer-sized
  DEPTH24_STENCIL8 depth texture, a listed pass and not a call; one instanced splat draw into
  a drawing-buffer-sized RGBA16F source, tested against that copy; six chain draws, a
  horizontal blur that downsamples the level above and a vertical blur at each of 1/2, 1/4
  and 1/8 of the drawing buffer, each level an RGBA16F pair with no depth buffer; and one
  composite onto the canvas.
- **Calls and triangles.** **+8 calls at any force size**, and 2 × sites + 7 triangles, with
  at most 1,024 sites (2,055 triangles). Ventfront's opening read 62–63 calls, Sorrowgate 53
  while any entity draws a splat and 45–46 otherwise, and the fight station 65, before the
  chromatic split added its one. Until #1001
  folded each downsample into its blur, the chain was nine draws and the halo +11 calls.
  The halo neither causes nor fixes the berth-ceiling breach of
  [#1027](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1027).
- **Memory.** 17.25 bytes per drawing-buffer pixel (source 8, depth texture 4, chain 5.25):
  **21.32 MiB at 1440 × 900 and ratio 1, and 47.97 MiB at 2160 × 1350 and ratio 1.5**, plus a
  64 KiB instance buffer, capped at 21.4 and 48.1 MiB and counted from the live targets. The
  canvas's stencil is a context buffer, not a target: it is reported, not capped, on or off.
- **GPU time.** The halo's cost is on − off `avgGpuMs`, read unpaced and queued on the
  named GPU, two runs each (`halo-cost.mjs`): **at most 0.40 ms at ratio 1 and 0.75 ms at
  1.5** at every station, and no station's conn frame over 1.2 ms at ratio 1 or 1.7 ms at
  1.5. Queued, it read 0.24–0.27 ms at ratio 1 and 0.54–0.59 ms at 1.5, and the conn frame
  where it draws 0.51–0.63 and 0.98–1.29 ms ([issue-1001](screenshots/issue-1001/README.md),
  "Six chain draws"), before the chromatic split; with it, the frame where it draws read 0.58–0.71
  and 1.12–1.43 ms ([issue-1003](screenshots/issue-1003/README.md), "The cost").
  `route-cost.mjs` read 0.29 and 0.54 ms for its stand-in route, and its depth copy cost the
  same with a canvas stencil present.
- **CPU time.** `avgConnMs`, the CPU side (the per-site cull, the sort to 1,024 and the
  instance upload), rises by at most 0.2 ms at the fight station. It rose 0.16 and 0.17 ms
  at ratio 1 and 0.15 and 0.20 ms at 1.5, and 0.08–0.24 ms at the other cameras where it
  draws: met, with no margin, since most of what is left is three's own cost of the pass's
  eight render calls.
  The nine-draw chain rose 0.19–0.26 ms.
- **Stations.** capture.mjs's four cameras on Ventfront and Sorrowgate, and the fight
  station of `stations.mjs` on Ventfront, at ratio 1 and 1.5.

**Chromatic split** ([art-direction.md](art-direction.md#atmosphere-rides-on-top-in-screen-space),
on wherever its check passes, with no setting; a development switch drives captures). It
runs after the halo, inside the same GPU-timer bracket. Its work is fixed by the drawing
buffer, not by what is in frame: one copy and one draw of the whole frame.

- **Passes.** One blit of the canvas colour, its samples resolved, into a drawing-buffer-sized
  8-bit target, a listed pass and not a call; and one full-screen draw onto the canvas.
- **Calls and triangles.** **+1 call and +1 triangle**, whatever is in frame. Ventfront's
  opening reads 63–64 calls with the halo drawn, Sorrowgate 54 while any entity draws a
  splat and 46–47 otherwise, and the fight station 66.
- **Memory.** 4 bytes per drawing-buffer pixel, an RGBA8 target in the canvas's own
  format, since three r169 always asks the context for alpha: **4.94 MiB at 1440 × 900 and ratio 1, and 11.12 MiB at 2160 × 1350 and ratio
  1.5**, counted from the live target.
- **GPU time.** The split's cost is on − off `avgGpuMs`, read unpaced and queued on the named
  GPU with the halo on, two runs each (`split-cost.mjs`): **at most 0.12 ms at ratio 1 and
  0.24 ms at 1.5** at every station. Queued, it read 0.06–0.09 ms at ratio 1 and 0.10–0.17 ms
  at 1.5. Split, the copy reads 0.05 and 0.10–0.11 ms and the draw 0.02 and 0.05–0.06 ms
  ([issue-1003](screenshots/issue-1003/README.md), "The cost").
- **CPU time.** `avgConnMs`, on − off, read −0.07 to +0.09 ms: run-to-run spread, since
  the split's CPU side is one render call and one blit.
- **Stations.** The halo's: capture.mjs's four cameras on Ventfront and Sorrowgate, and the
  fight station of `stations.mjs` on Ventfront, at ratio 1 and 1.5.

**Silt detail** ([art-direction.md](art-direction.md#silt-detail-and-seated-stones--spec),
in every match since #1103; `?seabed-detail=0` takes it out in a development build). A patch
on the terrain material the canvas already draws, and stones the prop layer already stands.

- **Passes, calls and triangles.** None. Ventfront reads 63–64 calls and 150,676–150,696
  triangles at capture.mjs's four cameras, and the fight 66–68 calls, on and off alike.
- **Memory.** One RGBA8 texel a cell, 4 KiB on a 32 × 32 map, a view; and a 128 × 128
  RGBA8 noise lattice, 64 KiB, once a page. The scours are pixels of the bake the view
  already holds. At High the lit ground holds one R8 texel a cell more, 1 KiB on that map,
  which says where the floor is basalt
  ([art-direction.md](art-direction.md#long-ridges-and-cracked-basalt)).
- **GPU time.** On − off `avgGpuMs`, unpaced and queued on the named GPU, two runs each:
  **at most 0.15 ms at ratio 1 and 0.30 ms at 1.5** at every station. It read 0.06–0.12 and
  0.11–0.26 ms, the close camera the most ([issue-1083](screenshots/issue-1083/README.md)),
  and a first cut that hashed its noise per fragment 0.27–0.49 and 0.46–1.05 ms. With it on,
  the conn frame read 0.64–0.82 and 1.25–1.67 ms: under the halo's 1.2 and 1.7 ms, by
  0.03 ms at the close camera at 1.5. Centred and promoted (#1103), it read 0.04–0.13 and
  0.11–0.26 ms, and the frame 0.82–1.01 and 1.42–1.84 ms
  ([issue-1103](screenshots/issue-1103/README.md)). **The close camera at 1.5 is over the
  1.7 ms line**, at 1.82–1.84 ms: the frame without the layer drifted from 1.41 to 1.58 ms on
  main since #1083. The owner promoted the layer over the line, and the drift is
  [#1114](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1114). Its bisect named
  #1079's instanced own models, and their fix brought the close camera at 1.5 from
  1.84–1.90 to 1.76 ms with the layer on ([issue-1114](screenshots/issue-1114/README.md)):
  still over, by 0.06 ms that main gained in smaller steps after `8851d622` or that #1079
  left, which two runs cannot separate. #1114 stays open for it. High's ridges and cracks
  ([art-direction.md](art-direction.md#long-ridges-and-cracked-basalt)) add 0.01 to 0.07 ms
  at ratio 1 and 0.04 to 0.18 at 1.5 at the home, low and survey cameras, and **0.29 and
  0.68 ms over a vent field**, which is no station of this line's
  ([issue-2227](screenshots/issue-2227/README.md#gate-6)). On 23 December 2026 the owner
  ruled that over a vent field High's 8 ms alone binds, and this line does not.
- **CPU time.** `avgConnMs`, on − off, read −0.16 to +0.13 ms: run-to-run spread, since the
  layer adds no per-frame work on the CPU.
- **Stations.** capture.mjs's four cameras and the fight station of `stations.mjs`, staged
  by `docs/screenshots/issue-1083/fight.mjs` as `halo-cost.mjs` stages it, on Ventfront at
  ratio 1 and 1.5. Sorrowgate keeps its own surface and never draws the layer.

It must fit within Low's counted limits above, not silently borrow historical
headroom from #286 as a current measurement. That reading measures CPU submit and overlay
time, not isolated GPU execution time.

For #974 and subsequent render-stack upgrades, desktop is the required hardware
target; the issue explicitly retires Termux as an acceptance requirement. The old
phone observations above remain historical, not an outstanding gate for this stack, and
since #1132 the phone is not a platform at all: the client is keyboard and mouse only.

### 7. Readability outranks richness

RTS readability beats realism, at every zoom the camera allows: faction from silhouette,
state from glow, threat from motion. If a detail survives only at full zoom, it is model
garnish, not game information — fine to keep in the bake, never a reason to raise texture
density. The glance test for any new visual: can a player who has read nothing tell *whose*
it is, *how loud* it is, and *whether it is theirs* in under a second?

The acoustic veil is held to this gate rather than excused from it. It is a **drain, not a
blur and not a blackout**: at its floor the chart still carries its ridges, its biome
boundaries and its route lines, and a player can still plan a move into water they cannot
hear — which is the whole point of a chart both navies own. A veil that hid the seabed the
player has already learned would read as a broken renderer rather than as dread
(`CLAUDE.md`), and it would be re-fighting [ui-ux.md](ui-ux.md) §5's settled "no
explored/unexplored state" by another route. The review question is one question: **can
you still route through the cold corner?** If not, the floor is too deep.

The ground is held to it at the survey dolly as well. Its shape there comes from survey ink
([map-visuals.md](map-visuals.md) §4) and from the fills as depth darkens them, not from
fills made brighter, and the question is again one question: **from the ink and the fills,
can you name the plateau, the trench and the rock?**

At the High graphics quality this gate is the limit on the lit world
([art-direction.md](art-direction.md#two-layers-two-laws), limit 6). A mark stands bare
there, with nothing under it to hold the world's light back
([art-direction.md](art-direction.md#a-mark-on-the-lit-world)). So the glance test and
both review questions are asked of the lit frame, and a lit ground that fails one is too
bright or too busy, whatever it cost to draw.

"At every zoom" is load-bearing, and true metre scale cannot satisfy it on its own: a 60 m
hull against kilometres of ground is a speck at survey distance. The conn view answers with
the far-zoom readability scale specified in [art-direction.md](art-direction.md) ("Camera &
Projection") — one view-wide factor that draws the fleet larger than the ground as the
dolly pulls back, clamped to exactly 1 at close zoom and render-only by rule. A new hull or
structure passes this gate at survey zoom *with* that scale applied; it does not get to
fail the glance test and call the scale someone else's problem.

### 8. Projection discipline — one camera, honest geometry

The camera spec in [art-direction.md](art-direction.md) ("Camera & Projection") is a gate,
not a mood note. The world renders through **one** perspective camera — freely aimed by the
player within its spec'd bands ([free-camera.md](free-camera.md) §4) — and everything that
carries gameplay information projects through that same camera: the Pixi mark layer asks it
(`projectPoint` / `resolveGround`) and never keeps a projection of its own. Measurements
conform, symbols billboard — a range ring is sampled onto the terrain so equal metres read
as the same water, while contact marks, bars and glyphs face the screen at local scale —
and no drawing path may approximate a ring as a screen ellipse or flatten a measurement it
should project. What is in water that a wall is drawn over is drawn beside the wall, its marks
with it, and no measurement is ([art-direction.md](art-direction.md#camera--projection), #2453).
The gate's content was always that nothing keeps a *second* projection, and
that is what freeing the camera does not touch.

What the freedom adds is a wider judgement: every gate judged "at every zoom the camera
allows" is now judged at every **angle** it allows too. A fleet legible at 55° may not be
legible at 12°, and a draw-call budget met looking down may not be met looking along, where
half the map is in frame.

An **atmosphere pass** (vignette, sway, parallax fog, chromatic split) still may not tilt,
shear or rotate the projection — sway is translation only. The player may turn the camera;
an effect may not, because an effect that bends a range ring has crossed from mood into
misinformation. The sonar scope stays the flat chart, and its camera box is the view's true
ground footprint: a trapezoid, because that is what a tilted camera honestly sees — and
under a free yaw it is also the compass, its far edge drawn heavier to say which way the
camera faces.

Tone mapping and a static environment must not move this camera or its projections.
The sway shares the world/overlay projection and respects reduced motion: it translates
the one camera after it is aimed, and reduced motion holds it at rest. The vignette is a
layer between the world canvas and the glass, so it never reaches HUD or contact ink
([art-direction.md](art-direction.md#atmosphere-rides-on-top-in-screen-space)). The
chromatic split is bounded to **1 px at frame edges** and excludes HUD and contact ink:
it is drawn on the world canvas alone, after the canvas pass and the halo, by a
full-screen draw that never reads the camera, and gate 6 allocates its copy and its draw.
None of this is permission to add a second camera in a lighting PR. One is licensed, by
the owner's call on 29 November 2026 (#1928): at High a searchlight's lamp looks down its
own cone to draw what stands in its light
([art-direction.md](art-direction.md#a-hulls-shadow-on-a-hull)). It carries nothing a
player reads and projects no mark, and only the world pass's light asks it.

## What `npm test` holds, and what only a screenshot can

The gates above are reviewed by looking at the picture, because most of them are claims
about the picture. Two things are not: whether the renderers *boot*, and whether a frame
costs what it costs. Those are now held by a headless smoke test in the ordinary suite
(`packages/frontend/test/rendererSmoke.test.ts` and the `renderer*.test.ts` files it was
split into), which builds both painters against a
canned match — a snapshot with contacts at every tier, a building under construction, a
hull below its Pressure Rating, hazards in three phases — and runs frames against them.

Only the two rasterisers are stand-ins. The Pixi and three.js scene graphs are real, so
what the test verifies is real: the overlay's eight layers are wired in the documented
order, the HUD's labels are built, a frame puts ink on every layer, thirty repeated
frames allocate **no new display object** (identity-checked, not merely counted — a
renderer that rebuilds its marks each frame holds its size while replacing everything in
it), own-force symbols return to their pools the frame after the force leaves while the
contact ghosts correctly outlive it, project-and-resolve round-trips inside one cell,
and teardown detaches every listener it attached.

The shell that owns both painters is held the same way
(`packages/frontend/test/gameCanvas.test.ts`). React renders to an object tree rather than
a DOM there, and the two host elements come from the same stubs, so what is checked is the
thing a composition root gets wrong: a server message that reaches the chart but not the
conn view, a snapshot that never reaches the mix, a device left open on unmount. It also
covers the two paths a screenshot review can never reach — a machine that can take a
screenshot has a GPU and a person to touch the page — namely that a client which finds no
WebGL says so and **takes no seat**, and that the mix stays silent until the first gesture
and opens on it.

Its budgets are **counted**, never timed — display objects, draw instructions, scene
objects, index counts — for the reason `packages/backend/test/match.test.ts` argues at
length about the simulation's budgets: a wall-clock maximum is the noisiest statistic a
shared runner produces, and a count is a property of the algorithm.

What it cannot hold is everything the gates are actually about. It has no GPU, so it
renders nothing; it decodes no art, so every hull is on its vector-fallback path; and it
would pass happily on a frame that drew the whole scene in the wrong colour, at the wrong
scale, or on top of the HUD. The gate-6 draw-call and triangle budgets are still read off
`__perspectiveProbe` in a real browser via the **run-game** skill, but for the share of the
calls one navy's models may ask at Low, which `lowBudget.test.mjs` counts off the committed
files. The screenshot in
the PR is still how a visual change is reviewed. The smoke test's job is to make sure
there is a picture to review.

## Review checklist for any PR that touches visuals

- [ ] New or changed hull/structure art goes through the pipeline of record (gate 1) —
  no bypasses, no one-offs
- [ ] Any new GLB passed hull-intake, and its four review maps were actually looked at
  (gate 2); environment models went through `--category env` and their light is inside a
  licensed world-light family
- [ ] Environment dressing is registry-instanced or seabed-baked — no hand-placed decor —
  and its placement is deterministic and render-only (gate 1)
- [ ] Emissive matches the unit's SIG band in [units.md](units.md), and the shipped maps
  sit on the gate-3 energy curve (`node tools/hull-maps/build.mjs` reports it)
- [ ] Every colour traces to a documented palette or token; no new hex values outside the
  style docs (gate 4)
- [ ] Enemy-facing rendering still caps at tier fidelity; own-force-only detail stayed
  own-force-only (gate 5)
- [ ] The change names the graphics quality it touches. A High change stays inside the
  gate-6 frame time and shows Low unchanged at the same cameras; a look change shows its
  frames beside its target frame (the `dev-loop` skill, "Look work")
- [ ] At Low, draw calls and triangles stay inside the gate-6 budgets, counted over every pass of
  the frame (`__perspectiveProbe` sums every pass and lists them as `passes`), a navy's own
  models ask no more than their share of the calls, and the map
  density contracts (`4` / `1.5` px/m) are untouched or changed on both sides at once
- [ ] A render-stack change reports the frame's GPU time, every pass summed, on the named
  GPU, before and after, owed on the collective GPU issue (gate 6)
- [ ] World marks still project through the conn camera — measurements conform, symbols
  billboard, no second projection, atmosphere effects stay screen-space (the sway
  translates the shared camera instead) and rotate nothing (gate 8)
- [ ] Gates 6 and 7 still hold **across the pitch band**, not only at the 55° home frame —
  a shot at 12° has far more map in it than a shot at 55° (gate 8)
- [ ] `npm test` still passes, including the headless renderer smoke test — a change that
  boots, pools and tears down correctly is the floor a screenshot review starts from
- [ ] Screenshot in the PR, taken via the **run-game** skill — a visual change is reviewed
  by looking at it, not by reading its diff
- [ ] If the change alters what things *should* look like (not just how they are built),
  [art-direction.md](art-direction.md) or [style-neon-noir.md](style-neon-noir.md) was
  updated first, per the docs-are-canonical rule

## Related

- [art-direction.md](art-direction.md) — what things look like: palettes, silhouette law,
  the Asymmetric Fidelity Law this doc enforces
- [style-neon-noir.md](style-neon-noir.md) — presentation tokens and the glow recipe
- [asset-prompts-3d.md](asset-prompts-3d.md) — the prompt kit, SIG glow bands, and model
  consistency checklist
- [units.md](units.md) — the SIG numbers glow is set from
- [tech-stack.md](tech-stack.md) — the performance budgets gates 5–6 live inside
- [map-visuals.md](map-visuals.md) — survey ink, the loudness ladder, and the gate-7
  question asked at the survey dolly
