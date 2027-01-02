# Echoes of the Abyss — Neon-Noir Style Guide

*(The presentation layer's visual register: black water as the canvas, neon as
information, dread as the mood. This doc is the source of every chrome colour —
`packages/frontend` transcribes it.)*

## Why neon-noir

Every mechanic in this game is an argument about **sound**. Neon-noir is that
argument made visible: in a lightless ocean, *emitting anything* — light, noise,
a ping — is how you are found. So the style rule is the game rule:

1. **Darkness is the default state.** Near-black fills roughly 85–90 % of any
   frame. The ocean is not "dark blue"; it is black with blue memory. With the lamp
   halo on, the world's own canvas keeps at least 95 % under 10 % luma
   ([art-direction.md](art-direction.md#lamp-halo--spec)).
2. **Neon is information, never decoration.** A glowing edge means a live
   system, a contact, a warning, a player choice. If a glow carries no data,
   cut it.
3. **Glow intensity encodes loudness.** The brighter something burns, the
   louder it is in the Echo Layer — a sub under way streaks light, a silent
   runner is a black shape against black water. Detail is something you *own*
   (see the Asymmetric Fidelity Law in [art-direction.md](art-direction.md)).
4. **Noir means consequence.** Hard rim light, deep shadow, flicker under
   damage, rain-on-glass reflection on every panel. The HUD is a pressure hull
   with instruments, not a website.

Since 11 November 2026 principles 1 and 3 are scoped by layer
([art-direction.md](art-direction.md#two-layers-two-laws)). Principle 1's 85–90 % and 95 %
are the campaign board's chart's. A match's world is lit, inside that section's limits.
Principle 3 is the tactical
layer's: loudness is read from an agent's lamps, halo and collar, in its
faction's hue. The world's own light is not loudness and wears no faction hue.

Since 20 December 2026 principles 2 and 4 are read with [Navy dress](#navy-dress) (#2182).
A match's console is glass tinted for its navy, and glass is not neon: its rim may catch a
sheen and may not glow, so every glow on the HUD is still information. Principle 4's
rain-on-glass is then the lens itself, which bends the water behind every pane. Since
December 2026 every menu is the same glass, and the port's is tinted for no navy.

The reference plates: the four Pressure Cartography survey plates
(I–IV) establish the dark-paper / neon-linework language, and the two
presentation plates (V–VI) establish the saturated neon register for key art
and the command UI:

| Plate | Subject | Register |
| --- | --- | --- |
| [I — Depth Strata](concept-art/plate-01-depth-strata.png) | Survey cross-section | Cartographic: near-black paper, thin accent linework |
| [II — Four Powers](concept-art/plate-02-four-powers.png) | Faction shape language | Cartographic |
| [III — The Echo Layer](concept-art/plate-03-echo-layer.png) | Resolution tiers | Cartographic |
| [IV — The Mouth](concept-art/plate-04-the-mouth.png) | The anomaly | Cartographic |
| [V — Submarine Classes](concept-art/plate-05-submarine-classes.png) | Hull line-up, surfaced at night | Neon-noir key art: magenta/cyan signage over black water |
| [VI — Build Menu UI](concept-art/plate-06-build-menu-ui.jpg) | Command panel mock | Neon-noir UI: glass cards, magenta bevels, cyan headers |

The painterly faction posters (`conceptart2.png`, `Copilot_*.png`) are a third
register — ember-lit propaganda art for campaign and marketing. They keep their
magma palette; neon-noir governs the **interface and in-game presentation**,
not the paintings.

## Core palette

Tokens, not suggestions. Anything drawing chrome uses these names.

### The blacks (the canvas)

| Token | Hex | Use |
| --- | --- | --- |
| `abyss-void` | `#03080E` | Deepest background — open water, app background |
| `abyss-floor` | `#070E1A` | Panel-adjacent background, minimap water |
| `abyss-panel` | `#0A1424` | HUD panel fill (before glass alpha) |
| `abyss-glass` | `#0D1C28` | Inset wells, code/readout backgrounds |

Backgrounds gradient *downward into black*, never upward into blue:
`abyss-floor → abyss-void → #000`. Depth is always below.

### The stone (rock faces)

Ground that admits no water — mesas, trench walls, the roofs over tunnels — speaks
in a hue-neutral stone ramp, not in a biome fill, because rock has no propagation
factor to encode:

| Token | Hex | Use |
| --- | --- | --- |
| `rock-face` | `#11161C` | Rock ceiling value — mesa tops, cliff lips; the ramp's fill, which a lit crag lifts by at most the terrain cap |
| `rock-shadow` | `#080C12` | Cliff bases, the shadowed ring where a mesa meets open ground |

Two rules ride with the ramp. It is **hue-neutral by construction** — near-grey with
the canvas's blue memory, never a warm or green cast, because a tinted rock would
read as a biome and biomes are what sound is priced by. And it never outshines open
ground: `rock-face` sits below the palest biome fill, so ground you can enter always
speaks louder than ground you cannot. Relief and mottle on rock are texture, centred
on the ramp under the same cap as every texture, which keeps a lit crag under the
palest fill; rims and cliff shadows darken only ([art-direction.md](art-direction.md)
"Reading the Sea Floor"). A roof's texture is the shape of the biome it stands in, in this
ramp and not in that biome's fill. `packages/frontend/src/game/seabed.ts` transcribes the ramp.

### The props (the seabed's furniture)

The twenty-nine environment models of [asset-prompts-3d.md](asset-prompts-3d.md) Block 4, and
the arch study's landmark in its Block 4b, take their base colours from this table. Each token is named for the glTF material that carries
it, hyphenated. `basalt` and `coral_stone` each carry two values, so their tokens take a
suffix saying which. Metalness is 0 on every one; roughness is the material's own:

| Token | Hex | Roughness | Material | Props |
| --- | --- | --- | --- | --- |
| `stone-dark` | `#15181B` | 1 | `stone_dark` | Both crags, coral growth, ruin block, dome shard, nodule bed's lumps, transit arch's masonry, rim crab's legs, the three swimmers' fins and eyes, the rim ray's lobes, tail and eyes, the drift jelly's manubrium, oral lobes and photophore seats, the comb jelly's comb rows and mouth, chitin growth's stock and knuckles |
| `stone-silt` | `#17150F` | 1 | `stone_silt` | Open boulder |
| `silt-drift` | `#211E15` | 1 | `silt_drift` | Nodule bed's drift, transit arch's sediment, wreck hauler's silt and growth, dead pipeline's silt, mining rig's spoil |
| `structure-rib` | `#160F0C` | 0.9 | `structure_rib` | Transit arch's exposed ribs and hung fittings, wreck hauler's hull, dead pipeline's pipe and saddles, mining rig's deck, legs and derrick |
| `basalt-trench` | `#14171A` | 0.96 | `basalt` | Trench slab, trench spire |
| `basalt-vent` | `#121517` | 0.96 | `basalt` | Vent chimney, vent basalt |
| `abyss-stone` | `#10161D` | 0.96 | `abyss_stone` | Resonance crystal, resonance pylon, crystal shrine |
| `coral-stone-ruin` | `#3A2B24` | 0.95 | `coral_stone` | Coral growth, ruin block, dome shard |
| `coral-stone-living` | `#171D19` | 1 | `coral_stone` | Coral tower |
| `kelp` | `#2A2916` | 0.96 | `kelp` | Kelp cluster, kelp stand (two-sided) |
| `carapace` | `#2F1F1C` | 0.9 | `carapace` | Rim crab's shell, claws and eyestalks, chitin growth's plates |
| `fish-flank` | `#212A2B` | 0.8 | `fish_flank` | Shoal fry, outer fish, deep fish and rim ray: the body, and the deep fish's photophore seats; the drift jelly's bell; the comb jelly's skin; the rim manta's back, lobes, tail, fins, eyes and every mark on its belly |
| `fish-belly` | `#555E61` | 0.8 | `fish_belly` | Rim manta's underside skin |
| `ember-base` | `#0B0806` | 1 | `ember` | Vent chimney, under `vent-ember` |
| `biolight-base` | `#0B1D19` | 1 | `biolight` | Kelp cluster, kelp stand, coral growth, under `flora-biolight` |
| `violet-seam-base` | `#06050A` | 0.9 | `violet_seam` | Resonance crystal and crystal shrine, under `crystal-seam` |
| `ore-trace-base` | `#0B0805` | 1 | `ore_trace` | Nodule bed's glint facets, under `ore-trace` |
| `civic-lamp-base` | `#0D0907` | 1 | `civic_lamp` | Transit arch's lamp glass, under `civic-lamp` |

Five rules ride with the table:

- **The runtime owns value.** `packages/frontend/src/game/environmentModels.ts`
  (`ENV_LUMINANCE_CEILING`) scales every prop so its brightest material sits at a 0.06
  linear diffuse luminance, and its other materials keep their ratio to it. So a token pins
  hue, saturation and the ratio between one prop's materials. Its lightness is not what
  draws, and on a one-material prop it is not read at all.
- **Stone is neutral, and growth is not.** The four stones — `stone-dark`, both basalts,
  `abyss-stone` — sit at hue 204–212°, the stone ramp's own blue-grey, under its rule.
  `coral-stone-ruin`, `coral-stone-living`, `kelp`, `stone-silt` and `silt-drift` carry a
  warm or green cast on purpose. They are growth and sediment, not bare rock. Coral stands
  where coral grows (Coral Ruins, Kelp Forest), kelp in the Kelp Forest and silt in Open
  Water, under a nodule bed's lumps wherever a resource field is, and against the three
  dead works (#2371) wherever one lies, as the wreck's and the pipeline's drifts, the
  growth on the wreck's edges and the rig's spoil, so each cast belongs
  to the ground it stands on (`ENVIRONMENT_PROPS`,
  `packages/frontend/src/game/environment.ts`). `silt-drift` is the one sediment paler
  than every stone: 1.73× `stone-silt`'s linear luminance (0.0131 against 0.0075), so
  under the ceiling rule above the bed's `stone-dark` lumps sit at 0.68 of its drift and
  read as dark ore on pale silt rather than the other way round. No stone is paler than
  `stone-dark`: the nearest, `basalt-trench`, sits 6% under it. The paler tokens are growth,
  both corals and kelp, whose cast belongs to their own ground, which is why no existing
  token could do that job.
- **A rib is neither stone nor growth.** `structure-rib` is the built substrate that missing
  cladding exposes on the transit arch, warm with two centuries of water. At 0.0054 it sits
  at 0.61 of `stone-dark`, so the ribs read darker than the masonry they carry. On the arch
  the ceiling rule puts the masonry at 0.68 of its sediment and the ribs at 0.41. The three
  dead works (#2371) wear it whole under `silt-drift`, hull, pipe and lattice, so each sits
  at that 0.41 of its own silt: dark work, paler ground.
- **A body is neither, and is its own colour.** `carapace`, `fish-flank` and `fish-belly`
  are the eight public decorative bodies' (#1711, #1777, #1837, #1867, #1858,
  [asset-prompts-3d.md](asset-prompts-3d.md) Block 4's variant): the carapace a dark russet at sRGB hue 9°, redder than `coral-stone-ruin`; the
  flank a cold pewter at sRGB hue 186°, between the stones' blue and the living coral's green,
  so a fish reads as a body against rock and kelp alike. Under the ceiling rule the crab's
  `stone-dark` legs sit at 0.53 of its shell and a fish's fins at 0.41 of its flank. The
  drift jelly takes the swimmers' pair and no token of its own: a `fish-flank` bell over a
  `stone-dark` core at the same 0.41, a stalk and five short oral lobes under the bell's
  middle, a quarter as far out as its margin, so the pale bell is the silhouette and the
  core a dark tuft under it. Its six photophore seats are the core's `stone-dark`, where
  the deep fish's are its flank's own: six dark flecks on the pale margin until the
  runtime lights them, and the bell's material is the bell and nothing else. The comb
  jelly takes the same pair (#1858): a `fish-flank` skin under eight ladders of
  `stone-dark` comb plates and a `stone-dark` mouth slot, dark on pale at the same 0.41
  until the runtime lights the rows, and the skin's material is the skin and nothing
  else. `fish-belly`
  is the rim manta's underside and nothing else. Two readings were written. **The whole
  body in `fish-flank`**, the renderer paling the faces that look down, is a pattern the
  file does not carry, and the belly's marks would have nothing to stand dark against in
  the file. **A token for the underside alone** is taken. It is a cool grey at sRGB hue 195°, 12%
  saturated, the flank's cold cast with half its colour out. It is the one pale hex in
  this table, and pale is a ratio here and not a level: at 0.1080 linear luminance it is
  five times `fish-flank`, and the runtime sets the level. Under the ceiling rule a prop's
  brightest material takes the props' level, so the file's belly would stand where a
  fish's flank does. No frame draws it there: a match lifts the manta's
  belly to a register of its own, 0.7, over a body's 0.16 and over a vessel's cladding
  ([art-direction.md](art-direction.md#a-manta-shows-its-belly)), the author's call on
  #1867, waiting on the owner. Its back, lobes, tail and fins sit at 0.199 of the belly,
  darker against their own body than any other body's second material. The gill slits, the blotches and the mouth on that belly are geometry in
  `fish-flank`, so they read at the back's level on the pale skin. Intake fences no base
  colour, only emissive, triangles, the count of materials and their vertex attributes, so
  nothing but this rule holds a token's lightness. One prop that is no body wears
  `carapace` too: the chitin growth's plates (#2371), over a `stone-dark` stock at the
  crab's 0.53, chitin being what the token was mixed for.
- **A lamp's base is near-black.** The five `-base` tokens sit under the
  [World light](#world-light--the-terrain-carve-outs) families. The emissive is what reads,
  and the base does not compete with it.

A new prop takes an existing token, or a new row here first.
`tools/hull-models/seabed.mjs` `ground` transcribes the table. No prop uses `rock-face` or
`rock-shadow`, which stay the terrain bake's.

### The ink (the survey)

The lines a survey drew on the ground — the coastlines — take one hue-neutral
token, laid at different strengths and patterns rather than in different colours
([map-visuals.md](map-visuals.md) §4):

| Token | Hex | Use |
| --- | --- | --- |
| `survey-ink` | `#7A8C99` | Every coastline, blended in encoded space at 9–9.5% |

It is neutral for the stone ramp's reason, and no more saturated than `rock-face`: a
tinted line would be read as a biome. It is not a neon and not light. At its strongest it
lifts the ground less than the quietest map-furniture outline and an unselected detection ring
do, and [map-visuals.md](map-visuals.md) §5 is the ladder that holds it there.
`packages/frontend/src/game/surveyInk.ts` transcribes it.

### The neons (the signal)

| Token | Hex | Carries |
| --- | --- | --- |
| `neon-cyan` | `#35E0FF` | Interface voice: headers, holographic overlays, own-force data, sonar linework |
| `neon-magenta` | `#FF3DA6` | Chrome voice: panel bevels, selection, focus, build-menu framing (plate VI) |
| `neon-violet` | `#8B5CF6` | The Mouth, resonance, Hadron territory — the *unexplained* |
| `neon-amber` | `#F2B233` | Economy and loudness: costs, SIG mid-band, construction |
| `neon-red` | `#FF3B30` | Threat: ping reveal radius, crush-depth warnings, SIG high band |
| `neon-teal` | `#5FD0C0` | Friendly units and structures on the scope |

Assignment rule: **cyan tells you, magenta asks you, red warns you.** Passive
readouts are cyan; anything interactive (buttons, selection, drag states) is
magenta; anything that will get you killed is red. Violet is reserved — it
appears only where the design says "unresolved", so that seeing it means
something.

### Text

| Token | Hex | Use |
| --- | --- | --- |
| `text-bright` | `#D6E6F0` | Primary copy, values |
| `text-dim` | `#6F8A9C` | Labels, captions, secondary copy |
| `text-cyan` | `#A8D0E0` | Readout values inside glass wells |

## The glow recipe

A neon element is never a flat colour. It is three layers:

1. **Core** — the token colour at full opacity, 1 px stroke or the glyph itself.
2. **Halo** — the same colour at 35 % opacity, blurred 6–10 px (CSS:
   `text-shadow`/`box-shadow`; Pixi: a second stroke at higher width and low
   alpha — cheap and good enough at RTS zoom).
3. **Reflection** — on key art and menus only: the colour repeated below the
   element at 10–15 % opacity, vertically smeared (plate V's water line).
   In-game, the moving water does this job; do not fake it on the HUD.

Budget, for interface elements: at most **two halo layers per element**, and halos
never stack on adjacent elements — plate VI reads because each card has one magenta bevel
glow and one cyan header glow, nothing more. Bloom-everything is the failure
mode of this style; when in doubt, darken the neighbourhood instead of
brightening the subject. The conn view's lamp halo is not this recipe: it is world-side
light from own lamps, every lamp summed in one field under one curve
([art-direction.md](art-direction.md#lamp-halo--spec)).

The scope's own furniture is not a neon element either. Its sweep is a flat `neon-cyan`
hairline below full opacity, trailing a faint wedge of the same ink, and its range rings are
flat hairlines. None takes a halo, and all are drawn under the returns
([ui-ux.md](ui-ux.md) §5), as the chosen console mockup draws them
(`docs/concept-art/hud-mockups/chrome.mjs`, `scopeFace`). A full-opacity haloed line turning
every 4 s on a permanent instrument would be the brightest thing on the scope while carrying
no information, which is bloom-everything by another route.

## Typography

- **Display** (faction names, plate titles, "SUBMARINE UNITS"): condensed
  industrial grotesque, uppercase, tracking normal. Weight carries hierarchy,
  not colour. The shipped face is **Big Shoulders Display** (SPEC — chosen with
  the logo, [naming.md](naming.md)), vendored into the frontend so the shell
  works offline; the fallback stack stays condensed so an unloaded font reads
  narrow rather than wide.
- **Data** (labels, costs, coordinates, everything else on the HUD): monospace,
  uppercase, letter-spaced `0.12–0.16em`, small sizes (11–13 px at 1080p). This
  is the survey-plate voice and the current `game-overlay` voice; keep them the
  same font.
- Numbers get the neon; labels stay `text-dim`. A cost is `COST:` in dim grey
  and `1300` in amber-to-red (red when unaffordable — plate VI renders all
  costs hot red; in the live UI red is reserved for *can't afford*, amber for
  *can*, because red must keep meaning threat).
- In a match each navy sets these two voices in its own two faces, and labels, a key's
  words and prose in Saira, one face for all four ([Navy dress](#navy-dress)). The port
  keeps the two faces above, the display for a title and the data for a value, and takes
  Saira for the rest. The roles and the rule that every readout is tabular do not change.

## UI chrome — the plate VI card

The card the chrome was first drawn on, and what the glass took the place of
([Navy dress](#navy-dress)): in a match on 20 December 2026, and in every menu after it. No
screen shows it now. A HUD with no seat still keeps it, and every information ink is still
measured against it ("The pane", below). Anatomy of any such panel or build button,
transcribed from the build-menu plate:

1. `abyss-panel` fill at 82–90 % opacity over the scene (glass, not opaque).
2. 1 px `neon-magenta` bevel, outer halo per the glow recipe. Inactive panels
   drop the halo and dim the bevel to 40 %.
3. A cyan header band: uppercase mono title, thin `neon-cyan` rule beneath.
4. Corner registration ticks (the plates' survey marks) instead of rounded
   corners; radius stays ≤ 4 px.
5. One diagonal scanline/noise texture at ≤ 4 % opacity across the HUD's plates —
   the strip and the console, one texture for both, never per-panel, and never over
   the playfield, where it read as a second pattern against the ground (#1559).
6. Disabled = desaturate and dim to 40 %, never grey-out: a dead console still
   has phosphor in it.

Selection and focus follow the same voice: hovering a build card raises the
magenta halo; committing flashes the core white for one frame (a cavitation
"pop"), then settles.

## Navy dress

[ui-ux.md](ui-ux.md) §12.5 makes a match's console one glass, tinted for the navy the player
commands, and keeps the layout, every value and every ink the same for all four. A menu is
the same glass: the seat's over a match, and in the port a fifth, tinted for no navy. These are
the glass's tokens, taken from the frames the owner accepted on 20 December 2026
([concept-art/hud-liquid-glass/](concept-art/hud-liquid-glass/README.md), #2182). Until then
this section held four material dresses, brass, nacre, gunmetal and paper (#2178), which
were built and not accepted.

### The pane

A pane is four layers in its panel's outline, drawn in this order:

1. **Two shadows**, below the pane and never above it: a contact line 1.5 px down at 45 %,
   and a soft drop 8 px down at 34 %, inset 6 px. Both are cut away under the pane's own
   outline, since the glass shows what lies behind it and not its own shadow.
2. **The lens**, the whole outline. The water behind the pane is magnified about its
   centre, and bent outward across the rim band by a displacement map computed from the
   outline's signed distance. The water is read once a pane, and every colour bends alike.
   The frames read it three times, once a colour, for a fringe at the rim. That held a match
   to 20 frames a second on the GTX 1070, and the owner took the single read on 23 December
   2026 ([#2264](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2264)). Then a
   0.6 px blur, saturation 1.7 and brightness 1.08, over the tint at seven tenths of its
   alpha.
3. **The field**, the outline inset by the rim band: the lens's output frosted by the
   navy's blur, saturation 1.5 and brightness 0.8, then capped (below), then veiled by
   `rgba(4, 9, 14, 0.18)` under the tint as a vertical gradient, 1.25, 0.7 and 1 times its
   alpha. Every text in the pane stands on the field.
4. **The rim**: a 1.2 px line on the outline in the navy's rim colour, strongest at the top
   left and the bottom right, a white sheen on the rim band alone, 13 % at the top left
   fading to nothing halfway down and stopping at the field's edge, and a dark inner line
   1.5 px in at 42 %. Ornament (bolts, pins, a titanium edge, a staff) is
   drawn here, inside the outline.

The **cap** is what holds rule 3 of §12.5 over a lamp's core or a searchlight's pool: the
field never shows the water brighter than the level at which every ink the pane carries
keeps its own floor on the field as finally seen, its veil and its tint included. The
glass's inks and a key's words take the floors rule 3 names, and every information ink the
lesser of 3:1 and four fifths of its contrast on the plate VI card. Solved
that way the level is 26 to 36 of 255 by navy, and the contact log's, on its deeper veil,
41 to 47. The port's is 33. It is a darken blend, the lesser of the water and that grey, laid after the frost
and before the veil, so the tint still lies over it. Over the four frames' console it moves
0.4 to 5.8 % of pixels by more than 2 levels and under 0.1 % by more than 12. Under a lamp
behind a pane, it is what keeps every word. The rim's sheen lies on the band and never over
the field, so the solve, which leaves it out, holds wherever a word stands. Laid over the
field, as the frames drew it, the sheen put the dimmest information inks of the
colour-vision palettes under their floor over the brightest water at any strength, and at
its corner's 13 % no level held. The owner ended it at the rim on 20 December 2026
(#2182).

Every pane is cut from its panel's box. The strip, the orders, the ribbon and its readout,
MENU and the hint line take three quarters of their navy's rim band: a short pane with a full
rim has no field left for its type. The console's blocks and the two
logs take the full band, and the scope's disc 4 px more, bending 1.2 times as hard, as the
frames draw it (the owner, 21 December 2026, #2182). The contact log's field is veiled at 0.26 and tinted at six
tenths: Tier 1's ink, the dimmest of the four, is read on it, and a tint lifts the ground it
lies on.

What stands on a field is drawn on it, not cut from it. A key is a well in its block's
field: live, white from 8 % at its top to 2.5 % at its foot; greyed, 2 %; the tells ink at
11 % when on and the asks ink at 7 % when armed; rimmed 1 px in its navy's rim colour, or in
that ink, and its navy's corners up to 14 px. The HUD's canvas draws a live key flat at 6 %,
since it rebuilds its shapes every frame and a gradient there is a texture a frame. The tab
on show is a white pill 19 px tall in its card's head, where the frames have it as tall as a
capsule of its own ([ui-ux.md](ui-ux.md) §12.5, "The tabs and MENU"): from 20 % at its top to
6 % at its foot, with a white line at 55 % along the top, a dark one along the foot and a 10 px
shadow under it. The canvas draws it flat at 13 %, with the white line alone. A fleet
chip is a key, live while it holds a hull or a group and greyed while it is empty. A tag,
such as the selection card's `PR2`, is black at 20 % under the `chip` ink. The SIG tube is
dark glass, `rgba(2, 6, 10, 0.55)`, with a white streak at 22 % along its top; its liquid is
the band's ink.

**A menu's controls are the same wells** ([ui-ux.md](ui-ux.md) §12.5, "The menus' glass").
A key is one, with a glint of white at 18 % along its top, and 15 % to 6 % under the pointer
with its rim at half strength. It is lit in the tells ink where it is on or commits, at 11 %,
and in the asks ink where it waits on the player, at 7 %. A keyboard's focus is a 2 px ring in
the tells ink, 2 px off the key.

| Control | Drawn as |
| --- | --- |
| A choice of a few | a row of tabs: a capsule of the tube's glass at 40 %, and the tab's white pill, as tall as the capsule, under the one on show |
| A slider | the SIG tube, 8 px tall, its liquid the tells ink at 58 % and its thumb white. Ten full tubes at full strength are a wall of light |
| A switch | the same tube, 34 × 18 px, lit in the tells ink when it is on |
| A text, a list, a roster | a well in black at 24 % |
| A key's name | a tag in black at 30 %, in the data face |
| A cost about to be paid | a well lit in `neon-red` at 14 %, its words in `text`. The key that pays it is lit at 30 % |
| A navy to choose | a key rimmed in that navy's neon signal ([below](#faction-accents-on-a-neon-noir-ground)), its glyph in the same ink and its name in `text` |

A greyed key takes the `off` ink in place of the card's 40 %: rule 3's floor for greyed words is
4.5:1, and words dimmed to 40 % read 2.6 to 3.5:1 on the field.

| Navy | Tint | Tint alpha | Rim colour | Corners | Rim band | Bend | Magnified | Frost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Consortium | `#967042` | 0.16 | `#FFE4BE` | 12 px | 12 px | 210 | 1.16 | 1.2 px |
| Commune | `#409E80` | 0.15 | `#D6FFEC` | 24 px, 40 px at the bottom right | 13 px | 300 | 1.22 | 1.5 px |
| Directorate | `#606284` | 0.17 | `#E2E4FF` | 5 px, 14 px chamfers at top left and bottom right | 11 px | 180 | 1.14 | 1 px |
| Knights | `#3460AA` | 0.17 | `#E8F0FF` | 8 px | 10 px | 160 | 1.12 | 0.6 px |
| The port | `#3A78A0` | 0.15 | `#D8F1FF` | 18 px | 12 px | 240 | 1.18 | 1.2 px |

The port's tint is a sea blue, greyer and greener than the Knights', and it carries no
ornament. *Bend* is the displacement's scale: an offset of half that many pixels where the map
swings fully. Ornament by navy: the Consortium's two bolts and the Knights' two pins, 2.6
px, at the top corners of a pane over 120 by 60 px; the Directorate's titanium edge along
each pane's top, `#ECF0FF` at 85 %; and the Knights' staff, five rules 3 px apart at the
foot of a pane over 80 px tall, in their rim colour at 10 %. The Knights' two rule lines
are doubled.

### Inks

The glass's own seven inks are one set for all four navies, and every information ink stays the
colour-vision palette's ([Colour-vision palettes](#colour-vision-palettes)).

| Role | What it inks | Hex |
| --- | --- | --- |
| `text` | Body type and values | `#EEF4F7` |
| `title` | A panel's title | `#DCE6EC` |
| `chip` | A chip's words | `#F7FAFC` |
| `label` | Labels, glosses, captions, a legend | `#B4C4CF` |
| `off` | A greyed control's words | `#9AA8B2` |
| `tells` | A toggled key, a passive readout | `#40E0FF` |
| `asks` | Anything interactive and armed, and every line in the hint's capsule, a refusal's too ([ui-ux.md](ui-ux.md) §2) | `#FF4FD8` |

Three colours more are drawn in the frames and are no ink: the rim of the depth readout's
capsule, `#8CF0E1`, the rim of the hint's, `#FFA0E6`, and the SIG scale's ticks, `#C8D6E0`.

`tells` stands 26 ΔE from the friendly teal and Tier 2 and Tier 3's inks, its three
nearest, and `asks` 43 ΔE from crystal's violet, its nearest, so neither reads as
information.

Three ramps are drawn in the glass beside the inks: the bolt and the pin radial, lit from a
point four tenths across and a third down, and the SIG liquid from top to foot:

| Ramp | Stops |
| --- | --- |
| A Consortium bolt | `#F3D9A4`, `#9C7440`, `#3A2A16` |
| A Knights pin | `#FFFFFF`, `#9DB3D6`, `#2A3A5A` |
| The SIG liquid, mid band | `#FFD98A`, the band's ink, `#B9800F`, top to foot |

The frames draw only the mid band's liquid, in the standard palette. No ramp is written for
the other two bands or the other palettes, so until one is, a band's liquid is its ink, flat.

### Type

| Navy | Display | Data |
| --- | --- | --- |
| `plate` | Big Shoulders Display 600 | the system monospace |
| Consortium | Oxanium 700 | Share Tech Mono |
| Commune | Audiowide | Space Mono |
| Directorate | Saira Stencil One | Kode Mono |
| Knights | Bruno Ace SC | Geist Mono |

The port is set in the `plate` row's two. Labels, a key's words and prose are Saira 400 to
600 in all of them, 12 px at the least.
Every face is under the SIL Open Font License 1.1 and is vendored beside the display face
(`packages/frontend/src/assets/fonts/`), so the client still works offline. Every data
face is monospaced, which is what keeps a readout's digits from shifting. A large numeral
is set in its data face's bold, except the Consortium's: Share Tech Mono has one weight,
and it is never synthesised bold.

## Faction accents on a neon-noir ground

Faction identity (see [factions.md](factions.md) and the palette table in
[art-direction.md](art-direction.md)) rides *on top of* the chrome. The faction
colour appears in unit running lights, wireframe silhouettes, and the
player-colour trim only: a frame never wears it. A match's frame is its navy's glass
([Navy dress](#navy-dress)), tinted bronze, sea green, slate or cyanotype, which is no
navy's signal colour, and the port's is clear glass. One key wears a navy's colour, the
one a commander picks that navy with.

| Faction | Neon signal | Noir treatment |
| --- | --- | --- |
| Bathyarch Consortium | Hazard amber `#F2B233` | Sodium work-lamps, flicker on damage — industrial light that *labours* |
| Pelagia Commune | Biolight green `#8FE36B` | Soft pulse (~0.5 Hz breathing), no hard edges — glow dims as hull drops |
| Abyssal Directorate | Biolight crimson `#C2465E` | Rows of small points (plate II's eye-lines), never area glow — except a maw, below |
| Hadron Knights | Resonance violet `#C9A6FF` | Razor-thin constant lines, pale ground edges — the only faction whose light never flickers |

### Console accent — proposed

[ui-ux.md](ui-ux.md) §12.5 leaves one dress open: a faction accent on the selection card
and the command card's rule line. It is proposed, not adopted, and drawn in the
[console mockups](concept-art/hud-mockups/README.md). These are its inks.

| Faction | Console accent | Source |
| --- | --- | --- |
| Bathyarch Consortium | `#8C8378` | Its own iron-grey accent. Its amber glow is `neon-amber`, the console's price and SIG-mid ink |
| Pelagia Commune | `#8FE36B` | Its glow |
| Abyssal Directorate | `directorate-console` `#7A5A9E` | Its bruise violet `#2D1B3D`, lifted to read on `abyss-panel`. Its crimson glow sits beside `neon-red` |
| Hadron Knights | `#C9A6FF` | Its glow |

`directorate-console` is the one token here no faction table carries. It is faction ink,
not `neon-violet`, the same way the Knights' violet is, so violet's reservation for the
unresolved still holds on the chrome. It holds 3.1:1 against `abyss-glass`, over the 3:1 a
non-text mark needs, and sits 1.75 stops below the Knights' accent; the glyph beside it
resolves the rest (§11).

#### Console accent, per colour-vision palette

The palettes below cannot reuse their own faction accents here. Under the eye each palette
is for, four of them land on or near an ink the console already speaks in: Pelagia's sky
blue reads as `neon-cyan` (2.8 ΔE under protanopia), the Directorate's ochre as the threat
ink (4.6 under deuteranopia) or `SIG mid` (5.3 under protanopia), and its tritanopia crimson
stands 22.6 from `SIG high`, under the floor below. Neither does `directorate-console`,
which falls on `neon-magenta` under protanopia (7.3).

| Faction | Standard | Deuteranopia | Protanopia | Tritanopia |
| --- | --- | --- | --- | --- |
| Bathyarch Consortium | `#8C8378` | `#8C8378` | `#8C8378` | `#8C8378` |
| Pelagia Commune | `#8FE36B` | `#247C98` | `#A0ACD0` | `#00FFFF` |
| Abyssal Directorate | `#7A5A9E` | `#845C2C` | `#BCAC70` | `#E8CCFC` |
| Hadron Knights | `#C9A6FF` | `#6454D8` | `#6660D8` | `#04749C` |

Each row is measured the way `packages/frontend/test/palette.test.ts` measures the
palettes: a dichromat simulation and CIE76 ΔE, for the eye the palette is for. The
simulation is Viénot, Brettel and Mollon's (1999) for the red-green pair and Brettel,
Viénot and Mollon's (1997) for tritanopia. Every accent but the Consortium's and two of
tritanopia's, all below, clears its palette's SIG bands, threat, Tier-4
track, nodules and friendly ink by 25 ΔE (26 under the red-green pair), the SIG floor in
that test; clears `neon-cyan`, `neon-magenta` and `text-dim` by 15; sits 30 from every
other navy's accent, the faction floor; and holds 3:1 against `abyss-glass`, the fill the
client's plates draw. Plate VI's rule 1 above names `abyss-panel` for that fill; the two
disagree, this section measures what is drawn, and it does not settle which is right. Each stays in the hue families its table already keeps to: blue,
amber and neutral for the red-green pair; red, teal, blue and neutral for tritanopia. The
Consortium keeps its iron grey in all four, as its cladding does.

The margins are thin, and that is the finding: a dichromat's few hues are already spoken
for by the console's information inks. Seven of the twelve clear their tightest floor by
under 2 ΔE.
The Consortium's grey misses three: under deuteranopia it is 23.7 from the friendly teal
and 14.7 from `neon-magenta`, and under protanopia 25.5 from the friendly teal. The nearest
greys that clear them sit 3.1 ΔE (deuteranopia) and 1.3 ΔE (protanopia) from `#8C8378`,
too close to read as a different colour, so the row keeps the cladding grey and records
the miss. On the deuteranopia console its rule barely differs from the magenta it
replaces, and the glyph carries identity there, as it does everywhere (§11).

**Tritanopia's Directorate and Knights miss one floor each, for good.** Their accents were
chosen against a tritanopia projection that had no red-green axis, the one axis that eye
keeps ([#1905](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1905)). By the
projection that replaced it, the Directorate's `#E8CCFC` stands 5.1 ΔE from nodules and
the Knights' `#04749C` 17.1 from `SIG low`. Neither can be chosen to clear every floor
([#1914](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1914)). Of the
2,097,152 inks on an even-valued sRGB grid, 129 clear every floor an accent keeps, the
jelly lantern's among them. They are one cyan corner around `#00FFFF`, none of them more
than 27.7 ΔE from another, so only one accent can hold the corner against the faction
floor of 30. The Commune takes it, since its `#A0ECE8` stood 13.6 from the friendly teal
and 27.3 from the Directorate's accent. It takes `#00FFFF`, the corner's widest margin,
1.88 ΔE over the friendly teal. The other two rows keep their inks and record the misses, as the Consortium's grey does. The glyph carries identity there,
as it does everywhere (§11), and the test pins each miss.

**The tritanopia Directorate is violet, and that is the one exception to its table.**
Tritanopia makes red the warning family — `SIG mid`, `SIG high`, threat and the track — so
no red accent clears them. The table bars violet because this eye sees a saturated violet
as a dull blue-grey: the Knights' standard primary `#8B5CF6` stands 13.9 ΔE from the Consortium's
grey and 15.0 from a Tier 1 contact. A pale violet reads as bone white instead, which is
why `#E8CCFC` falls on nodules. It stands 30.6 from the Consortium's grey. No ink that clears
its other floors clears nodules too: the furthest any reaches is 22.9 ΔE, a pale cyan
beside the Commune's, and in the accent's own hue about 17.

§12.5's "Doctrine marks" is the accent's argument in sound or depth: the accent marks
where a navy's doctrine bends a sound or depth number. These rows are its inks.
`palette.ts` transcribes them as `FactionInk.consoleAccent`, and `palette.test.ts` holds
them to the floors above, the Consortium's three misses and tritanopia's two pinned by name.

### The Directorate's one area glow: a maw is not livery

"Never area glow" was written about *livery* — how a hull signs itself as Directorate — and
the eye-lines are what does that signing. It was never a claim about apertures, and the
approved roster makes the distinction unavoidable: the Dredge's gullet is a 10 × 9 m lit
plate and its hopper throat a 12 × 8 m one, and between them they carry about 77 % of the
hull's upward-facing lit area against 26 crimson points sharing the other 23 %. The hull's
own UNIT block in [asset-prompts-3d.md](asset-prompts-3d.md) names both, so the conflict
predates any port of it.

Read literally, the rule condemns the best thing on that hull. A navy that eats — one paid
in Biomass for the fauna its noise draws in ([factions.md](factions.md)) — wants a lit
throat, and a glowing gullet on a deep-sea scavenger is the oldest lure in the ocean. So
the rule keeps its teeth and gains a boundary rather than an exception:

1. **Livery is points, always.** Every surface that says *whose hull this is* — the
   eye-lines, running marks, sensor blisters — stays rows of small points. Nothing below
   licenses a glowing panel on a flank.
2. **An aperture may glow as area, and an aperture is a hole.** It has to read as an
   opening *into* the hull: recessed, bounded by unlit chitin on every side, and shaped by
   the geometry it sits in rather than applied to a face. A plate stuck on the outside is
   livery wearing an aperture's name.
3. **One per hull, and only where the hull's function is ingestion.** The Dredge earns two
   because the second is the throat the first feeds. A gunboat does not get a maw.
4. **It is still on the navy's glow token and still on the gate-3 curve**
   ([graphics-standards.md](graphics-standards.md)), so a maw dims with SIG exactly as the
   eye-lines do. A hull running silent closes its mouth.

The Dredge passes on all four. The Directorate's Nodule Refinery is the second model with
apertures, and carries two on the same clause (#907, rebuilt in #947). The first is the
intake hopper's mouth, a lit floor sunk 2.6 m inside the rim of a hopper raised over the
belt's tail. The second is the crusher's maw that belt runs into — a hole cut through the
front shoulder of the structure's head, three of the dome's own cells by two and about 20 m
across. Its lit floor lies a fifth of the dome's radius in, and the throat between them is
the dome's chitin. Three fangs hang from its upper lip over that floor, and two mandibles
frame it. Both are on the same token. The rule above is what the next one is measured
against.

## Colour-vision palettes

[ui-ux.md](ui-ux.md) §11 commits to three palettes beyond the standard one —
deuteranopia, protanopia, tritanopia — and they ship regardless of whether
anyone asks, because the tier scale is not allowed to depend on hue in the
first place. Tiers already differ in **size, alpha, edge hardness and shape**
before they differ in colour, and a Tier-3 contact carries its faction's glyph
as well as its faction's ink. What these palettes fix is the second-order
work colour still does: telling a quiet plant from a loud one at a glance,
telling four navies apart in a crowded scope, telling an animal from a fleet.

Three rules govern all three:

1. **They move information colours only.** Chrome — `abyss-*`, `neon-cyan`,
   `neon-magenta`, the text ramp — is identical in every palette. "Cyan tells
   you, magenta asks you" survives every deficiency here: under the red-green
   palettes both sit on the preserved blue axis, and under tritanopia cyan
   reads cool and magenta reads warm. A bevel is not information. World light
   is not information either and moves all the same, so that no eye can take it
   for an ink that is: a jelly's lantern and a comb jelly's light
   in every palette, and four of the five families in the red-green pair
   ([World light](#rule-5-in-the-colour-vision-palettes)).
2. **Biome fills and Echo Mark residue do not move either.** The seafloor is
   deliberately desaturated to 5–10 % luminance and carries no hue-only
   meaning — propagation is read from the overlay and the numbers, never from
   the tint. Residue is already the quietest layer on the scope and its four
   kinds are told apart by radius and by which layer they sit in before they
   are told apart by hue; a battle stain and an industrial hum keep their
   warm/cool split under every deficiency here.
3. **Four factions cannot be four hues.** Deuteranopia and protanopia leave one
   usable hue *axis* (blue ↔ amber) and tritanopia leaves roughly two hue
   families (red-warm, green-cool) plus neutrals. So each palette spreads the
   four navies across **hue × luminance × saturation**, and the faction glyph
   is what actually resolves identity. The colour is there to make the glyph
   findable, not to replace it.

### Deuteranopia and protanopia — blue and amber

Both are red-green deficiencies and both are solved on the same axis, so the
two tables are deliberately near-identical. They diverge only where red was
carrying luminance: protanopia dims long wavelengths outright, so every hot
colour is lifted and every dark ochre is lifted with it. Inventing more
difference than that would be decoration.

| Role | Standard | Deuteranopia | Protanopia |
| --- | --- | --- | --- |
| Tier 1 contact | `#4A7A8C` | `#3E6E8A` | `#3E6E8A` |
| Tier 2 bearing | `#6FA8BF` | `#63A2C6` | `#63A2C6` |
| Tier 3 classified | `#A8D0E0` | `#AFD6EC` | `#AFD6EC` |
| Tier 4 track | `#FF6B5B` | `#FF8C26` | `#FFB84D` |
| SIG low | `#3FA86A` | `#2F8FD6` | `#2F8FD6` |
| SIG mid | `#F2B233` | `#B87E1A` | `#B87E1A` |
| SIG high | `#E0452F` | `#FFD94A` | `#FFD94A` |
| Threat | `#FF3B30` | `#D94010` | `#E06A00` |
| Friendly | `#5FD0C0` | `#5FD0C0` | `#5FD0C0` |
| Nodules | `#F2B233` | `#F5C542` | `#FFCF5C` |
| Resonance Crystal | `#B98CFF` | `#7FA0F5` | `#7FA0F5` |
| Fauna | `#5FA88A` | `#6E8C84` | `#6E8C84` |
| Jelly lantern (world light, High) | `#C56BC7` | `#7F00FF` | `#9900FF` |
| Comb light (world light, High) | `#D2DC28` | `#FFFF00` | `#FFFF00` |
| `vent-ember` (world light) | `#E06A2B` | `#CC7656` | `#CC7656` |
| `flora-biolight` (world light) | `#2E8C74` | `#4E8B4C` | `#4E8B4C` |
| `crystal-seam` (world light) | `#5B4A8C` | `#584996` | `#584996` |
| `ore-trace` (world light) | `#7A5634` | `#7A5643` | `#7A5643` |
| Bathyarch primary · accent | `#F2B233` · `#8C8378` | `#F5C542` · `#8C8378` | `#FFCF5C` · `#8C8378` |
| Bathyarch rust, on its plate alone (#2296) | `#9F5914` | none: the primary, darker | none: the primary, darker |
| Pelagia primary · accent | `#1FA67A` · `#8FE36B` | `#2E9BD6` · `#9BE0FF` | `#2E9BD6` · `#9BE0FF` |
| Directorate primary · accent | `#7A1B2E` · `#C2465E` | `#5E3A0F` · `#A8701C` | `#7A5218` · `#C98A2E` |
| Hadron primary · accent | `#8B5CF6` · `#C9A6FF` | `#2323A0` · `#6660D8` | `#2323A0` · `#6660D8` |

SIG runs cool → warm rather than green → red, and its three bands separate by
**luminance** rather than by hue: deep blue, dark amber, bright amber. Brighter
is louder, which is the reading the meter wants anyway. The green → amber → red
of the standard ramp collapses to two barely distinguishable yellows here — the
mid and high bands land 12–16 ΔE apart under simulation, which is "the same
colour" — so hue alone could not have carried it. The band label (`DRIVE HUM`,
`FULL PLANT`) and the number are beside the bar in every palette.

Green leaves entirely. Pelagia's biolight becomes a sky blue and the Commune's
"soft pulse, no hard edges" carries the identity that the hue used to. Fauna
goes neutral, and the reason is worth stating plainly: the standard palette's
cold organic green sits about 16 ΔE from Pelagia's algae teal to a *normal* eye
and 5–7 ΔE under either red-green deficiency. A colourblind player has never
been able to tell an animal from a Commune hull by colour at all — only by its
shape, which is the identifier the bestiary always intended. These
palettes put the colour back to work; they do not change the standard one,
because that is an art-direction decision and this is an accessibility issue. Bathyarch keeps amber, because
hazard amber is doctrine and amber is the one hue these deficiencies keep, and
the Directorate takes the dark end of the same axis — its livery is "rows of
small points, never area glow", which survives being dim. (The maw carve-out
above is an aperture rather than livery, and a hull carries one, the Dredge's
fed throat aside.)

### Tritanopia — red and green, no yellow, no violet

Tritanopia confuses blue with green and yellow with pink, and leaves the
red-green axis intact — so this palette is nearly the inverse of the two above.
Crimson and algae teal are *already* correct and do not move. Amber and violet
both go, save one proposed violet: the Directorate's console accent, under
"Console accent, per colour-vision palette" above.

This table and the reasons under it were drawn against a projection of this eye
that had no red-green axis ([#1905](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1905)),
and were read again against the one that replaced it
([#1914](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1914)). Every pair
below clears its floor in `packages/frontend/test/palette.test.ts`. One ink moved to get
there: Resonance Crystal's `#7FB8FF` stood 37.8 ΔE from nodules, under their 40, and
`#70B4FC`, at 41.2, is the nearest blue on an even-valued grid that clears them by at least 1 ΔE,
the margin the jelly lantern was given
([#1913](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1913)).

| Role | Standard | Tritanopia |
| --- | --- | --- |
| Tier 1 contact | `#4A7A8C` | `#2E6A72` |
| Tier 2 bearing | `#6FA8BF` | `#4FA6A8` |
| Tier 3 classified | `#A8D0E0` | `#A6E0E4` |
| Tier 4 track | `#FF6B5B` | `#FF4A4A` |
| SIG low | `#3FA86A` | `#3FA8A0` |
| SIG mid | `#F2B233` | `#9C4634` |
| SIG high | `#E0452F` | `#FF3B30` |
| Threat | `#FF3B30` | `#FF3B30` |
| Friendly | `#5FD0C0` | `#5FD0C0` |
| Nodules | `#F2B233` | `#F0E0C8` |
| Resonance Crystal | `#B98CFF` | `#70B4FC` |
| Fauna | `#5FA88A` | `#7A7A88` |
| Jelly lantern (world light, High) | `#C56BC7` | `#CB68C3` |
| Comb light (world light, High) | `#D2DC28` | `#6A422A` |
| Bathyarch primary · accent | `#F2B233` · `#8C8378` | `#F0E0C8` · `#8C8378` |
| Bathyarch rust, on its plate alone (#2296) | `#9F5914` | none: the primary, darker |
| Pelagia primary · accent | `#1FA67A` · `#8FE36B` | `#1FA67A` · `#8FE36B` |
| Directorate primary · accent | `#7A1B2E` · `#C2465E` | `#A02030` · `#E0566B` |
| Hadron primary · accent | `#8B5CF6` · `#C9A6FF` | `#0A3348` · `#1F6EA0` |

Bathyarch's sodium lamps go pale rather than saturated — under tritanopia a
saturated amber reads pink, in the warning family's hue, and stands 17.8 ΔE from
the jelly lantern's orchid, under the 25 the lantern keeps from every navy's ink, so the
Consortium becomes
bone-white work-light and keeps its iron-grey cladding. Nodules follow it, as they follow Bathyarch's
amber in every other palette: ore is what the Consortium is *about*. Hadron's
resonance violet becomes a deep instrument blue — this eye sees the violet as a
dull blue-grey, 13.9 ΔE from the Consortium's cladding — and the Knights' "razor-thin constant lines,
pale ground edges" is the half of their identity that was never in the hue.
Resonance Crystal follows Hadron into a cold blue, which is the same argument
the standard palette makes with violet: the resource and the faction that is
made of it should read as the same substance.

Fauna is the hard case here and the table shows it honestly. Tritanopia's usable
hues are red-warm, green-cool and neutral; the Commune already owns green and
the tier ramp already owns teal, so the animals take a cool neutral rather than
a fifth green that would be indistinguishable from both. A classified animal is
only ever drawn from Tier 3 and always as its species' shape in dots
([map-visuals.md](map-visuals.md) §8), so the shape is the identifier and the
colour is what makes it findable.

### What a palette may not do

- It may not change **alpha, radius, edge hardness or shape** on the tier
  scale. Those are the fidelity encoding, they are not colour, and a palette
  that touched them would be re-encoding the Asymmetric Fidelity Law rather
  than recolouring it.
- It may not introduce a hue outside its own table. Gate 4 of
  [graphics-standards.md](graphics-standards.md) applies to all four tables
  equally: these *are* the source of truth, and `packages/frontend/src/game/palette.ts`
  transcribes them.
- It may not make anything invisible to make something else clearer. Every
  entry above keeps the luminance class of the colour it replaces, so a
  palette swap never costs contrast against `abyss-void`.

## Reduced motion

Four animations in the interface are decoration wrapped around information,
and [ui-ux.md](ui-ux.md) §11 requires each to have a static equivalent
"that carries the same information":

| Animation | Static equivalent | What must survive |
| --- | --- | --- |
| The scope sweep (4 s a revolution) | A fixed cyan cross-hair on the scope's anchor, drawn at the same alpha | The sweep never carried information — it is out of phase with the 5 Hz tick on purpose so nobody believes it finds things. The anchor it rotates about *is* information: it is where the ping rings are measured from |
| Screen-edge exposure flash (2 s decay) | A steady wedge on the same bearing, held for the same two seconds, then gone | The bearing, and the fact that it is *live*. A hold-then-cut keeps both without a ramp |
| The loudness collar's crackle (200 ms grid) | The same crackle at the same width, its seed frozen | The **amplitude**, which is the reading — a still crackle is exactly as wide as a moving one, so the loud hull is still the ragged one. Frozen rather than removed, because unlike the three below the movement was never the message: the width was |
| The crush-depth badge pulse (~0.5 Hz) | A filled badge at constant full alpha, with a hairline rule under it | "This hull is below its Pressure Rating and losing tonnage that will not heal." The pulse said *unrecoverable*; the rule says it without moving |

Reduced motion does **not** touch the ping wavefront, the acquisition brackets,
the mark fade-in, or the contact ghost decay. Those are not decoration: an
expanding ring is the ping's radius over time, brackets closing are the
acquisition, and a fading mark is decaying confidence. Removing them would
remove information, which is the opposite of what the setting is for. The rule
is: **if the motion is the message, it stays.**

## Motion and FX timing

- **Sonar cadence is the heartbeat.** The Echo Layer resolves at 5 Hz
  (`SIM.ECHO_HZ`); contact fade-ins, scope repaints, and HUD pulse animations
  quantise to that 200 ms grid so the interface *feels* like sonar, not video.
- **Ping**: expanding `neon-red` ring with a white core front, 1.5 s to the
  2,400 m radius, leaving a decaying afterimage — the most expensive light in
  the game should look expensive. The ring is the *noise*, out to who hears it,
  and not the 900 m reveal, whose returns keep the echoes' own clock
  ([audio-direction.md](audio-direction.md) §5, #2237). It runs at one speed, and
  keeps its centre where the ping went out when the hull sails on. The core is
  white only while the front moves, so no place wears it. The afterimage is the
  ring at 2,400 m, fading until the 3 s emission ends. A ping nobody ordered, a
  picket's cadence, draws none, and an enemy's draws none: its centre would be the
  pinger's position, which the server withholds.
- **Damage**: chrome flicker (2–3 dropped frames of bevel glow), cavitation
  distortion per [art-direction.md](art-direction.md) UI FX.
- **The loudness collar's glow** ([ui-ux.md](ui-ux.md) §3.5) is gated on SIG,
  halo width and alpha together. This is "darken the neighbourhood instead of
  brightening the subject" as a rule rather than as advice: the collar is on
  *every* own hull and structure, so a halo of fixed weight is bloom-everything
  by construction — a base and a handful of hulls lit the chart up and the
  loudest of them was no easier to find for it. The core is never gated; it is
  the reading.
- **The loudness collar's crackle** ([ui-ux.md](ui-ux.md) §3.5): radial noise on
  the sweep, re-seeded on the 200 ms grid like everything else here. **Its
  amplitude rides SIG** — sub-pixel on a hull in Silent Running, widest at the
  top of the red band — and that is the whole of why it is in this document. An
  effect that crackled the same at every reading would be decoration on a
  permanent instrument, which is what the Don'ts below exist to prevent; one
  whose width *is* the reading is the glow recipe carrying information, like
  the lamps in "World light" below. Both ends of the sweep stay pinned to the
  true radius: twelve o'clock is the origin and the far end is the reading, and
  a gauge whose needle jitters cannot be read to the stop.
- **Camera**: keep the existing slow sway and vignette; add a barely-visible
  magenta/cyan chromatic split (≤ 1 px) at the frame edges only.

## World light — the terrain carve-outs

Light belongs to *agents and instruments*; the seafloor stays dark. But three
biomes are *defined* by things that emit — magma in the cracks, life in the kelp,
charge in the crystals ([environments.md](environments.md) asks for all three) —
and a vent field with no embers is not a vent field. One place was *built*:
[habitats-art-brief.md](habitats-art-brief.md) already draws Sorrowgate's lamps in key
art, "few, low, and the only warm thing for a kilometre", and in-engine they stand on
the Upper Concourse, the drowned city's terminus. The fifth is the ore: a resource field is
*where the game's economy is*, and the owner licensed a trace on it (#1555) so a field reads as
ore and not as stone by hull-light alone. So terrain-owned light exists, in exactly five
families, and nothing else on the ground ever emits:

| Token | Hex | Where | What it is |
| --- | --- | --- | --- |
| `vent-ember` | `#E06A2B` | Thermal Veins | Sparse ember points in the cracked ground — the original carve-out, unchanged — and on the chart the steam over a chimney's mouth, puffs climbing on the 5 Hz grid |
| `flora-biolight` | `#2E8C74` | Kelp Forest, Coral Ruins; and in a match a wall's foot ([art-direction.md](art-direction.md#environmental-shapes)) | Dim tips on kelp stalks and living coral — points and short lines, never a glowing canopy |
| `crystal-seam` | `#5B4A8C` | Resonance Fields | A dull internal seam in the crystal props — violet is already licensed here ("resonance" is one of its three contexts) |
| `civic-lamp` | `#B8875A` | Coral Ruins with a floor at 350 m or shallower — the Upper Concourse; and Sorrowgate's arch ([licence](#the-arch-studys-licence)) | A steady tallow point standing low over the terminus, about one cell in three and never more than twelve to a map |
| `ore-trace` | `#7A5634` | Resource fields, any biome — the nodule bed | A dull glint in the crust of a few nodules on each bed: facets the size of a lump, never a lit drift. The same charge a crystal seam carries whole, in the trace of it the ore keeps ([economy.md](economy.md) §2's two modelled resources are one substance at two grades) |

**These rules are the campaign board's chart's, whole.** Since 11 November
2026 the world layer may be lit, and every match's is
([art-direction.md](art-direction.md#two-layers-two-laws)): rules 1 to 3 are released
there, save rule 1's sentence that keeps terrain light out of the lamp halo's source.
That section's "Move smoothly" answers rule 3's reason. Rules 4 and 5 bind both.
A world-owned source the lit world adds, such as the Lid's glow, and each biome's water
hue take their tokens in this section before they are drawn. An own hull's searchlight is
agent light and keeps its navy's glow.

**The Lid's glow at High.** One world-owned source joins the five families in a match:
`lid-glow`, `#5A6B80`, the light the ground takes from the whole water
above it. It is the colour of the cold ambient the shared model rig already carries
([art-direction.md](art-direction.md#shared-model-lighting--abyss-render-stack)), so the
ground under the Lid and the hulls in it stand in one colour of light; its level is the
ground's own. It has no direction and casts no shadow: there is no sun below the Lid. `LID_GLOW` in
`packages/frontend/src/game/palette.ts` transcribes it.

**The water's hue at High.** In a match the water wears the hue of the
biome under it ([art-direction.md](art-direction.md#reading-the-water)). Six tokens, one a
biome: the biome fill's own hue at one luminance, linear 0.05, with a fifth of its chroma
eased out. Only a token's chromaticity is drawn, since the water's brightness is the depth
ramp's. Rule 5 holds them as it holds the families: each is its fill's hue, which no
faction and no interface token wears. The owner accepted them with High's first step on
19 November 2026 ([#1801](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1801)), and
`WATER_HUE` in `packages/frontend/src/game/palette.ts` transcribes them.

| Token | Hex | Biome |
| --- | --- | --- |
| `water-open` | `#2B4157` | Open Water |
| `water-thermal` | `#5D3529` | Thermal Veins |
| `water-kelp` | `#28453C` | Kelp Forest |
| `water-trench` | `#37404C` | Abyssal Trench |
| `water-resonance` | `#443961` | Resonance Fields |
| `water-coral` | `#334148` | Coral Ruins |

**Life's own light at High.** *Accepted with
[#1837](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1837) on 17 December 2026, and `jelly-lantern` with the
lanterns on 13 December 2026 ([#1939](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1939)), and a deep fish's seats with #1857 on 21 December 2026.* Three more world-owned sources, each the light a
body of the free-water crater's decorative life carries of its own
([art-direction.md](art-direction.md#life-in-the-worlds-light)), and the same body on a
skirmish map since #2367 ([map-visuals.md](map-visuals.md) §8).

`life-glint`, `#B9BFA2`, is one point on a schooling fry's flank, and one on each of a
deep fish's six photophore seats (#1857). A pale bone white with
no neon's chroma: warmer than every contact tier's blue, greyer than the civic lamp's
tallow, and no navy's glow, so rule 5 holds. It is not the fauna colour: that is the
stipple's, on the tactical layer.

`jelly-lantern` is a drifting jelly: its bell, its seats and the beads of its strands
([art-direction.md](art-direction.md#a-jelly-is-a-lantern)), by the fleet and in the far
bloom over the free-water crater's bowl, which is the same jelly 120 times
([art-direction.md](art-direction.md#a-far-bloom-of-lanterns)). The owner's target shows a
jelly as a lantern of pink-violet light, and its brightest pixels are `#BFA6E2`, at a hue
of 265 degrees: the hue of Hadron's glow, `#C9A6FF`, within a degree. A world light takes
no agent's token (rule 5), and violet is reserved, so that hue does not transfer, as the
target's cyan ring did not. It was the first world light a palette owned, as a navy's
inks are, and four of the families followed it
([Rule 5 in the colour-vision palettes](#rule-5-in-the-colour-vision-palettes)):

| Palette | `jelly-lantern` | Nearest of a navy's inks, a contact tier, a chrome neon or `neon-violet`, to the eye it serves |
| --- | --- | --- |
| Standard | `#C56BC7` | Hadron's glow, 25.4 dE |
| Deuteranopia | `#7F00FF` | `neon-violet`, 30.5 dE |
| Protanopia | `#9900FF` | `neon-violet`, 34.3 dE |
| Tritanopia | `#CB68C3` | Bathyarch's accent, 26.0 dE |

The standard palette's is an orchid pink at 299 degrees, in the gap between the two hues
that flank it: 35 degrees pinker than Hadron's violet, and 29 bluer than `neon-magenta`
at under half its saturation. No one pink holds for every eye. The first cut's
`#CC7AD4` stood 4.2 dE from a Tier 2 contact to a deuteranope and 8.2 from Pelagia's
primary to a protanope. So the lantern
moves with the palette, to a saturated violet in the red-green pair and to an orchid a
shade pinker for a tritanope, and its
floor is the one an information ink keeps: 25 dE from every navy's primary, accent, glow
and console accent, every contact tier, the chrome's two neons and `neon-violet`, as the
eye its palette serves sees them. `packages/frontend/test/palette.test.ts` holds it in
all four palettes.

**Tritanopia's lantern is the standard orchid, a shade pinker.** Its first token, the
violet `#8026D9`, was chosen against a projection of that eye with no red-green axis
([#1905](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1905)). By the
projection that replaced it that violet stood under the floor at four inks, 15.4 dE from
Bathyarch's accent at the nearest, and the first cut's pink stands 19.5 dE from it. The
owner's call of 24 November 2026 was a token chosen to the floor, as the families' are
([#1913](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1913)). `#CB68C3` is
the nearest colour to the standard orchid, at its luminance, that stands 26 dE clear: 26.0
from Bathyarch's accent and console accent and 27.4 from the Directorate's accent, at 305
degrees, 3.5 dE from the standard token to a normal eye. A second model of this eye
(Machado, Oliveira and Fernandes 2009) puts its nearest ink at 36.0 dE. Its margin is
1 dE where a family's is 3, because no pink or violet at that luminance stands more than
26.8 dE clear; one 28 dE clear is a quarter brighter. It is the one colour-vision
lantern that is no saturated violet: to a tritanope a saturated violet is a grey or a
dull blue, and deuteranopia's `#7F00FF` would stand 8.1 dE from a Tier 1 contact. The
owner looked at a software rasteriser's frames of it on 25 November 2026, in
[screenshots/issue-1854](screenshots/issue-1854/README.md), and found them fine (#1938).

The floor leaves out the resource inks, the SIG band, the fauna colour and the other
world lights, because no pink or violet clears all of those at once in a colour-vision
palette. What that costs, each to the eye its palette serves: the tritanopia lantern
stands 6.3 dE from `civic-lamp`, 9.4 from that palette's `vent-ember` and 21.0 from its
`SIG mid`, and the standard lantern 22.1 from the Resonance Crystal ink. Place and form
hold those apart: a lamp and an ember stand on the ground and a field's ink lies on it,
and a lantern is a bell hanging in open water. The lantern carries no information: it moves
so that it cannot be taken for an ink that does. It is not `neon-violet`, which is the menu's and
never shares a frame with it, and it stands for nothing unresolved. Whether it reads
apart from a lamp and from a panel's bevel in play is still the owner's glance. The five
families above keep a floor of their own, 15 dE:
[Rule 5 in the colour-vision palettes](#rule-5-in-the-colour-vision-palettes).

`comb-light` is a comb jelly: its skin and its eight comb rows
([art-direction.md](art-direction.md#a-comb-jelly-is-eight-seams-of-light)), the deep
body that lives under the Shelf's 400 m line where the lantern lives over it
([free-water-slice.md](free-water-slice.md) §5, "Life by depth band"). *Accepted with
the comb jellies on 13 December 2026 ([#1939](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1939); #1858), and taken in
all four palettes on the named GPU at promotion
([issue-2154](screenshots/issue-2154/README.md)).* It is the second hue of the crater's life, so a hue tells depth, by the
owner's calls of 24 and 27 November 2026: a token a palette owns, held to the lantern's
floor, in a sulphur lime. It keeps that floor from the same inks, and from its own
palette's lantern as well, since a second hue that an eye cannot tell from the first
tells that eye nothing:

| Palette | `comb-light` | Nearest of a navy's inks, a contact tier, a chrome neon or `neon-violet`, to the eye it serves | Its palette's lantern |
| --- | --- | --- | --- |
| Standard | `#D2DC28` | Pelagia's accent, 36.8 dE | 134.6 dE |
| Deuteranopia | `#FFFF00` | Bathyarch's primary, 28.4 dE | 208.2 dE |
| Protanopia | `#FFFF00` | Bathyarch's primary, 39.3 dE | 218.1 dE |
| Tritanopia | `#6A422A` | Bathyarch's accent, 28.4 dE | 28.4 dE |

The standard palette's is a yellow-green at 63 degrees, in the gap between Bathyarch's
amber at 40 and Pelagia's biolight at 102. Two readings were written for the owner. **The
target's blue**, near `#1E90FF`, measures clear, 34.6 dE from Hadron's accent at the
nearest, but blue is the contact tiers' family and the red-green palettes' tiers and
Pelagia are blue, so it could not carry to them. **A sulphur lime** is taken. No one lime
holds for every eye. A red-green eye sees the standard token as Bathyarch's amber, 7.5 dE
from it to a deuteranope and 20.7 to a protanope, so the pair shares the yellow at the
gamut's corner, the furthest that hue reaches from the amber. A tritanope has no yellow:
that eye sees the lime 2.4 dE from the Directorate's console accent and the pair's yellow
6.1 from Bathyarch's primary, and both as a pink, which is the lantern's.
The lightest colour that holds both floors for that eye is a dark umber at a CIELAB
lightness of 36, and none over 33 holds them by 3 dE. So tritanopia's is `#6A422A`, at a
lightness of 32 under the lantern's 59, and the pair is told apart there by lightness, an orchid over an umber, and
by form. It is drawn as it stands, a ninth as bright as the standard lime, which is what
that costs.

Its floor leaves out what the lantern's does. What that costs, each to the eye its
palette serves: the tritanopia token stands 7.8 dE from `ore-trace`, 21.6 from that
palette's `SIG mid` and 24.7 from its `crystal-seam`, and deuteranopia's 23.3 from its
`SIG high`. Place and form hold
those apart, as they do for the lantern: a trace lies on a nodule bed and a band is a
meter's, and a comb jelly is an egg hanging in open water under 400 m. In the standard
palette it stands 36.8 dE from Pelagia's accent, the hue of a Commune hull's searchlight
motes; whether a comb jelly beside that beam reads as life or as lit water is the
owner's glance.

All three are placed by the fixture's authored loops and answer nothing a match does
(rule 4). `LIFE_GLINT` and each palette's `lantern` and `comb` in
`packages/frontend/src/game/palette.ts` transcribe them.

**A vent's breath at High.** *Accepted with #1837 and #1853 on 17 December 2026.*
The steam over a chimney's mouth is world light in `vent-ember`, as the table says, on the
chart. In a match, over every chimney standing, it is drawn as matter
and takes no token of its own: a column shows by the light that falls on
it, which is `vent-ember` from the mouth under it, `lid-glow` above, and an own hull's
searchlight in its navy's glow where one crosses
([art-direction.md](art-direction.md#the-vents-at-work)). Rules 4 and 5 hold: it is
placed by the map's chimneys, and wears no hue but those lights'.

**Snow in a beam at High.** *Accepted with
[#1855](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1855) on
17 December 2026.* Marine snow is the water's, in the water's one blue.
The fine snow inside an own hull's searchlight is drawn as matter too, and takes no
token of its own: a mote shows by the beam that falls on it, in that navy's glow, and by
nothing else ([art-direction.md](art-direction.md#snow-in-a-beam)). It is agent light on
the world's matter, so rule 5 holds as it holds for the beam, and rule 4 is not asked of
it: the snow is placed by a fixed table and answers nothing, and the light on it answers
its hull's SIG, as gate 3 has it.

**A storm's light at High.** *In development, by the owner's pick of 2 January 2027
([#2643](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2643)).* A resonance storm is
the charge of the crystals let go, so its light is theirs: `crystal-seam`, the active palette's, at
full, and toward white only where a bolt strikes. It takes no token of its own, and no navy's
violet. It is the one world light that answers anything, and what
it answers is its own public clock, which no hull moves ([hazards.md](hazards.md) §1): a storm is a
warning, and this is how it is read ([art-direction.md](art-direction.md#a-storm)). Rules 1 to 3 are
released for it as for every light in a match, and rule 5 holds.

Every family obeys the same five rules, and they are gates, not suggestions:

1. **World light is points and seams, never area glow.** No lit ground, no
   glowing fills, no halo recipe — the glow recipe above belongs to the
   interface. A world light is a small emitter in a dark world, full stop. Terrain-owned
   light never enters the lamp halo's source, which is own agents' lamps only. The arch
   study's lamp pools are the one exception, on its landmark alone
   ([licence](#the-arch-studys-licence)).
2. **The vent ember is the brightness ceiling.** No family renders brighter than
   `vent-ember` does today — dim, small, swallowed by fog at any distance. The
   85–90 % darkness budget and the 5–10 % seafloor luminance floor stand
   untouched; world light is what makes the darkness read as *inhabited*, not a
   way around it.
3. **Static or 5 Hz-quantised.** Embers flicker on the sonar grid; flora,
   crystal and civic light hold steady or step on the same 200 ms bucket. Smooth video
   glow on terrain reads as an agent, which is a lie.
4. **Deterministic and stateless.** Placed by the map, identical for every
   client and every screenshot, and never brightening with activity, occupancy,
   proximity or anything else a player could read as a signal — a world light
   that responds to the game is an instrument, and instruments live on the HUD. Water
   an own hull stirs to light is that hull's own, not the world's
   ([art-direction.md](art-direction.md#what-binds-both-layers), limit 4).
5. **No UI hue ever touches it.** The families have their own tokens,
   deliberately away from the neons — `vent-ember` redder than Bathyarch's
   amber, `flora-biolight` dimmer and greyer than Pelagia's biolight,
   `crystal-seam` duller than Hadron's crystal glow, `civic-lamp` yellower than the
   ember and greyer than every faction's warm glow, `ore-trace` browner and darker than
   both the civic lamp and the Nodules' own chart ink — so nothing in the world
   can be mistaken for the interface, or for a faction.

The four prop families as exported, effective emissive luminance being the material's
emissive luminance times its `KHR_materials_emissive_strength`: `vent-ember` 0.18,
`flora-biolight` 0.11, `crystal-seam` 0.11, `ore-trace` 0.14. The trace shipped at 0.08,
the dimmest of them, and the owner raised it after #1563 so a bed reads from the home
dolly: between the seam and the ember, and still under the ember (rule 2), since a glint
that out-shone the ember would make a bed the brightest thing between two bases. The seam shipped at 0.05 and was lifted to
biolight parity once the prop-luminance normalisation (a 0.06 diffuse ceiling, see
Block 4 in [asset-prompts-3d.md](asset-prompts-3d.md)) made the crystal's stone read: at 0.05 the
seam's brightest pixel matched the stone's lit facets at the closest zoom (250 m), so
nothing on the prop read as *light*. At 0.11 the seam is the brightest thing on the prop
at 250 m, gone into fog by 700 m, and still under Hadron's crystal glow on a structure at
the same distance (0.37 against 0.43 rendered sRGB luminance). Rule 2 holds: the ember
stays the ceiling by a factor of 1.6.

The civic lamp is no prop, so it has no export: it is a point in the ember cloud, priced
the way an ember is. The arch study's four lamps are the one exception, below. An ember draws `vent-ember` at 0.55 times its flicker, a mean of 0.33;
a lamp draws `civic-lamp` at a steady 0.12. With each hue's luminance priced in, a lamp
renders at about 70 % of an ember's mean and a quarter of its peak, so every lamp is
dimmer than a vent ember (#1533). The 350 m floor is the Concourse's 340 m and nothing
else: the 380 m Coral Ruins dividers on the skirmish maps are ground a hull rises over,
and a lamp on a choke would make it the warmest thing on competitive ground. The
caps, floor and level are TUNABLE in `packages/frontend/src/game/seabed.ts`.

**Suspended matter is not light.** Silt lifted into the water — the plume under an own
harvester while it dredges (#1512) and the sediment haze that hangs over a resource field
(#1555, `fieldHaze.ts`) — is drawn additively, so a spent mote adds nothing, but it is matter,
drawn as if lamp-caught, and not a family: it takes the silt colour, linear (0.78, 0.72, 0.60),
a warm grey that is no token of a faction's or a family's. The two differ in whose they are. A
haze is the ground's, so it is capped under the dimmest families — a mote peaks at 0.10 of the
silt colour, about 0.07 luminance against the seam's and the biolight's 0.11 — and keeps rules 3 and 4 as the
steam does: the 5 Hz grid, deterministic from the field's published values, never responding
to the game. A plume is the hull's, as its lamps are: a mote peaks at the throttle's share of
1.0, scaled by the throttle's SIG against Overburden's, as gate 3 has glow follow loudness,
and so it may respond to the throttle. The ladder weighs neither:
a soft fill, as §5 of [map-visuals.md](map-visuals.md) leaves a haze unweighed.

Silt an own mine or depth charge throws (#2512, [art-direction.md](art-direction.md#ui-fx))
is matter too, lit as the arch's dust is, below. It keeps the silt colour's red whole, 0.80 of
its green and 0.55 of its blue: the owner picked it in that warm tone, and under the Lid's blue
the colour as it stands read as snow. The bank along a storm's edge and the debris inside it
(#2643) are matter as well, a cool grey and a dark stone, in the Lid's glow and the storm's own
light.

The arch study adds two more kinds of the ground's matter, on its landmark alone. Silt sifts
from the arch's fractures and fittings: at most 256 motes from at most eight sites, sinking
and never drifting. It takes the silt colour at the haze's cap, 0.10 of it, and keeps rules 3
and 4 as the haze does. When the arch's cells turn to rock, its fall raises dust that
the Lid's glow lights ([#2429](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2429)):
silt still, but as bright as the light on it makes it, so the cap is not its rule. It answers
that ground change, and nothing else. Reduced motion holds the sift still and raises no dust
([sorrowgate-arch-study.md](sorrowgate-arch-study.md#the-dust-of-the-fall)).

Per-map count caps live in code beside the emitters (the `VENT_EMBER_CAP`
pattern in `PerspectiveView.ts`); [art-direction.md](art-direction.md) "Reading
the Sea Floor" and [graphics-standards.md](graphics-standards.md) carry the
enforcement. Fauna light — a Lampfry shoal's glow — is **not** world light and
needs no carve-out: the carve-outs are the ground's, and a shoal is life in the
water column. Nor is a public shoal an agent: it is map furniture, on rung 5 of
the ladder in [map-visuals.md](map-visuals.md) §5. So public life's glow belongs
to neither an agent nor an instrument, and rung 5 bounds it instead: soft,
additive dots, each at a furniture gain `ladder.ts` holds. An animal is an agent
only as a contact, on rung 7 (§8 there). Either way its colour comes from the
palette tables above. Rung 5 bounds public life's stipple.
Its modelled bodies and their light are world layer
([art-direction.md](art-direction.md#two-layers-two-laws)).

The [free-water slice](free-water-slice.md) §5's decorative animals are world layer's too, and
never a gameplay animal's: their bodies emit nothing, and each light one carries is a world
token's. No halo, new ground-light family or response to a participant is licensed. A schooling fry
carries one point of world light, `life-glint`, and a deep fish's
seats carry that token. A drifting
jelly is drawn as a lantern, `jelly-lantern`, the far bloom's 120 over the
bowl among them (#1859), and a comb jelly is drawn as eight seams of light,
`comb-light` (#1858), all three above.

### Rule 5 in the colour-vision palettes

Rule 5 binds in every palette, and a floor says what it asks. To the eye its palette
serves, a family's token stands **15 dE or more** from every navy's primary, accent and
glow, every contact tier, the chrome's two neons and `neon-violet`. The standard palette
and the red-green pair hold it; four of tritanopia's five do and its biolight cannot, as
this section ends by saying. The owner set it on
24 November 2026 ([#1854](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1854)).
It is the floor the fauna colour keeps from a navy, and the standard palette clears it as
it stands: its tightest is `flora-biolight`, 16.6 dE from Pelagia's primary. The lantern's
25 is out of a family's reach. At its own luminance and in its own hue, the furthest a
protanopia ember can stand is 22.2 dE, and a biolight 21.3.

The standard tokens did not hold it for a red-green eye: `flora-biolight` stood 3.2 dE
from Bathyarch's accent under protanopia, and `vent-ember` 10.1 from the Directorate's
glow under deuteranopia. So a family's token is a palette's own, as the lantern is:

| Token | Standard | Deuteranopia | Protanopia | Tritanopia |
| --- | --- | --- | --- | --- |
| `vent-ember` | `#E06A2B` | `#CC7656` | `#CC7656` | `#CA782D` |
| `flora-biolight` | `#2E8C74` | `#4E8B4C` | `#4E8B4C` | `#3D8C6B` |
| `crystal-seam` | `#5B4A8C` | `#584996` | `#584996` | `#5B4A8C` |
| `ore-trace` | `#7A5634` | `#7A5643` | `#7A5643` | `#7A5634` |
| `civic-lamp` | `#B8875A` | `#B8875A` | `#B8875A` | `#B8875A` |

The red-green pair shares its four, as it shares its SIG ramp. Each is the nearest colour
to the standard token that keeps its luminance and its family's hue and stands 18 dE
clear for both eyes, by the test's simulation and by a second one (Machado, Oliveira and
Fernandes 2009), which agree within 2 dE on these. The ember goes from orange to a dusty
terracotta, the biolight from teal to a leaf green, the seam a shade bluer and the trace
a shade redder. `civic-lamp` clears as it stands and does not move. The four are SPEC by that
rule and not by a frame: rule 5 is a gate, the floor is its measure, and the owner took
them as a correction to it on 24 November 2026. No target
frame was named for them. The owner read each as its family on 24 November 2026, at the
frames in [screenshots/issue-1854](screenshots/issue-1854/README.md). The nearest
held ink to each, to the eye its palette serves:

| Token | Deuteranopia | Protanopia |
| --- | --- | --- |
| `vent-ember` `#CC7656` | The Directorate's accent, 19.9 dE | Bathyarch's accent, 18.5 dE |
| `flora-biolight` `#4E8B4C` | Bathyarch's accent, 19.2 dE | The Directorate's primary, 18.9 dE |
| `crystal-seam` `#584996` | A Tier 1 contact, 21.9 dE | `neon-magenta`, 18.3 dE |
| `ore-trace` `#7A5643` | Bathyarch's accent, 18.6 dE | Bathyarch's accent, 18.4 dE |
| `civic-lamp` `#B8875A` | The Directorate's accent, 22.4 dE | Bathyarch's accent, 21.9 dE |

**Luminance does not move.** Every token keeps its standard luminance within 1.5%, so each
level in this section is every palette's: the exports' 0.18, 0.14 and 0.11, the ember's gain
against the lamp's, High's powers, and rule 2's order with them. Only the hue moves. A
prop's file keeps the standard token, which is what intake checks, and the client lays
the palette's over it as it draws.

The floor leaves out what the lantern's does: the SIG band, the threat ink, the resource
inks and the fauna colour. It leaves out the console accents too, which are the console's
and are never drawn in the world. What that costs, each to the eye its palette serves. In
the red-green pair every left-out information ink stands 20 dE or more from every family.
A console accent comes nearer three times: the standard `crystal-seam` 9.4 dE from the
Directorate's, the deuteranopia `flora-biolight` 12.7 from the Directorate's, and the
protanopia `civic-lamp` 12.9 from the Directorate's. The standard `flora-biolight` stands
12.1 from the fauna colour, as it always has.

Nor does it hold the families apart from each other, which rule 5 never asked. To a
red-green eye the ember and the lamp are one colour, 2.5 dE apart under deuteranopia and
5.0 under protanopia, where the standard pair stood 26.7 and 16.9. A protanope's biolight
joins them, 5.1 dE from the lamp and 7.3 from the ember. All three have to stand clear of
the Directorate's ambers on one side and Bathyarch's grey on the other at about one
luminance, and that gap is 45 to 48 dE wide. Place and behaviour hold them apart: an ember
flickers in the cracks of a Thermal Vein, a lamp stands steady on the Upper Concourse, and
biolight tips kelp and living coral.

**Tritanopia moves two, and its biolight stands under the floor.** Its seam, trace and
lamp are the standard palette's. By the test's projection of this eye, Brettel, Viénot and
Mollon's ([#1905](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1905)),
`crystal-seam` stands 16.7 dE from a Tier 1 contact, and `ore-trace` 21.4 and `civic-lamp`
20.1 from Bathyarch's accent, so the three hold the floor as they stand. The standard
`vent-ember` stood 4.3 dE from the Directorate's accent and `flora-biolight` 9.1 from
Hadron's, and Machado's model agreed: 6.8 from that accent and 10.0 from Pelagia's primary.
The owner's call of 24 November 2026 was a token to the floor for each
([#1854](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1854)), chosen by the
red-green pair's rule: the nearest colour to the standard token, at its luminance and in
its family's hue, by both models.

| Token | Nearest held ink to a tritanope | By Machado's model |
| --- | --- | --- |
| `vent-ember` `#CA782D` | The Directorate's accent, 18.0 dE | The Directorate's accent, 22.7 dE |
| `flora-biolight` `#3D8C6B` | Pelagia's primary and Hadron's accent, 11.0 dE | Hadron's accent, 11.1 dE |

The ember goes from orange to a yellower orange, 18 dE clear as the red-green pair's
four are.

`flora-biolight` cannot reach the floor for this eye. A tritanope has one axis of hue,
warm to cool, and at the biolight's luminance the cool side holds Pelagia's primary,
Hadron's accent, a Tier 1 contact and `neon-violet` already: no green at that luminance
stands more than 11.0 dE from all four. The colours that would hold 15 leave the family:
a pale sage at 1.8 times the luminance, for one, which would re-price every level that
"Luminance does not move" names, or a clay tan at the same luminance, 7.9 dE from the lamp. The owner took the nearest
green at that reach, in session on 25 November 2026, as #1913 said to record a lantern
that could not reach its own. `#3D8C6B` stands 11.0 dE from Pelagia's primary and Hadron's
accent, 11.1 from `neon-violet` and 11.3 from a Tier 1 contact, where the standard token
stood 9.1, and the test pins the family as this palette's one miss. Place holds it apart:
biolight tips kelp and living coral on the ground, and a navy's ink is on a hull or a mark.

What this palette's floor leaves out costs more than the red-green pair's does. The ember
stands 17.4 dE from `SIG mid`, the seam 15.5 from the fauna colour, the biolight 12.6 from
`SIG low` and 10.5 from Hadron's console accent. The ember and the lamp stand 15.7 dE
apart, where the standard pair stood 30.1 to this eye. The owner looked at the two new
tokens on 25 November 2026, at a software rasteriser's frames in
[screenshots/issue-1854](screenshots/issue-1854/README.md), and found them fine (#1938).

`WORLD_LIGHT` in `packages/frontend/src/game/palette.ts` is the active palette's five, and
`packages/frontend/test/palette.test.ts` holds the floor and the luminance.

### The arch study's licence

On 26 October the owner licensed three things the rules above do not otherwise allow, for
the Sorrowgate arch study ([sorrowgate-arch-study.md](sorrowgate-arch-study.md) §8) and
nowhere else, and a fourth on 29 October (§11). On 23 December 2026 the owner shipped the
arch with all four ([#2265](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2265)), so they
hold in every build, on the prologue's own look and on its public landmark alone
([graphics-standards.md](graphics-standards.md#1-model-backed-or-deliberately-procedural--no-third-path)
gate 1). Every other mission and every skirmish keep the five families and the five rules as
written, and any of the four anywhere else is a written decision here.

1. **Civic lamps at the court.** `civic-lamp` may stand at 1,500 m, below the family's
   350 m floor: four lamps on the intact arch's south face, two to a pier, 20–40 m above its
   foot and at least 40 m apart, and none on the ruined arch. They are the model's own
   emissive, lamp glass over `civic-lamp-base`, at an effective emissive luminance of at most
   0.11. That is the biolight's and the seam's level, under the ember's 0.18 (rule 2). They
   sit outside `CIVIC_LAMP_CAP`, which counts the ember cloud's points.
2. **Lamp pools, rule 1's one exception.** Each lamp lights the arch's own masonry, ribs and
   sediment within 20 m of it, falling to nothing at 20 m, so no two pools meet. Nothing
   else takes that light: not the seabed, a scattered prop, a hull, the water, the snow or
   the sift. A hull lit by a world lamp would read louder than its SIG
   ([graphics-standards.md](graphics-standards.md#3-glow-encodes-loudness--always) gate 3),
   and lit seabed would break the 5–10 % floor. The brightest lit stone stays under the lamp
   beside it, under a vent ember's mean breath, and under the escorts' brightest lamp pixel
   in the same frame, so the flight stays the first read. There is no shadow, no halo and no
   scene light, and the lamp halo's source stays own lamps only.
3. **A guttering step.** Rule 3 lets a civic lamp step on the bucket, and the row above
   holds it steady. These four hold steady and dip to 60 % for one or two buckets, each lamp
   at most once in any 2 s, never two in one bucket and never above the steady level. Their
   pools step with them. The dips are a hash of the lamp and the bucket, so nothing in the
   match moves them (rule 4).
4. **Court bounce and material contrast.** Licensed on 29 October for the study's
   normal-view refinement ([sorrowgate-arch-study.md](sorrowgate-arch-study.md) §11). The
   arch's own materials take a diffuse term as from the court floor, from the south and 30°
   below level, in the rig's ambient colour and with no hue of its own. Nothing else takes
   it. On 30 October the owner restated its strength in display terms: the least whole gain that lifts
   H's piers 5 luma over the court floor and holds L's span face 5 off the Descent wall,
   never past the escorts' laminate, their brightest lamp pixel or the ember's mean breath
   (§11). The landmark's diffuse ceiling rises from 0.06 to at most 0.10, and
   `structure_rib` drops to roughness 0.55–0.7 while the stone and silt stay matte. It is
   surface light, not emission, so rule 2's ceiling is untouched, and the pools' ceilings
   above bind it.

The lamps go dark on the first bucket after the arch's cells turn to rock. Before 10:40
they mark the station the flight holds. After it the Concourse's lamps are again the one
warm thing in the frame, and that is the way up (#1533). Reduced motion holds the four at
their steady level. The court's key-art cyan stays key art: rule 5 still keeps every UI hue
off the ground.

**The four lamps are lights of the world**
([#2378](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2378), accepted by the
owner on 27 December 2026). The licence was written for the unlit frame. The lit world releases
rules 1 to 3
(above, "These rules are the campaign board's chart's, whole"), so each lamp pools on the
court's floor, glows in the water and lights a hull beside it, as every civic lamp does,
from where its glass hangs. The two on a pier share the power two lamps of one place have.
The stone keeps its own pools and the bounce, and the glass still gutters; the glow and the
floor hold steady, as a vent's do. The ruin lights nothing.
[sorrowgate-arch-study.md](sorrowgate-arch-study.md#12-in-the-lit-world) has the
rest.

## Don'ts

- No neon on terrain or biomes — the seafloor stays desaturated
  (`BIOME_COLOR` in `packages/frontend/src/game/palette.ts`); light belongs to
  *agents and instruments*. Terrain-owned light exists only as the five
  **world-light families** above — vent ember, flora biolight, crystal seam,
  civic lamp, ore trace — under their five rules. It is world-light, not neon: no UI hue
  ever touches it, and no sixth family gets added without amending this doc first.
- No violet outside the Mouth/resonance/Hadron contexts. The logo **is** a
  Mouth context — [naming.md](naming.md) "The logo" — so the title masthead
  and its throat-light token (`mouth-glow`, `#C9A6FF`) are licensed; the rest
  of the shell and the HUD keep the reservation untouched.
- No full-saturation fills — neon is edges, strokes, glyphs, and points, never
  a filled rectangle.
- No white UI. The brightest steady element is `text-bright`; pure white is
  reserved for a core that stays nowhere: the ping's front while it moves, and
  the commit flash's one frame.
- No stacking halos on interface elements, no bloom slider: the lamp halo is one toggle.
  Two glow layers per interface element, hard cap.
- No tint on information. The glass's tint or rim never inks a SIG band, a tier, a
  threat, a resource or a price, and no tint is a navy's signal colour.
- No lit ornament. A bolt or a pin is a small fill with one white point on it, a rim is a
  1.2 px line, and the glass's sheen is white at 13 % at most: none of them ever glows.

## Transcription targets

- `packages/frontend/src/index.css` / `App.css` — CSS custom properties for
  the tokens above plus the two type voices (`--font-display`, `--font-data`);
  the DOM shell (overlays, menus) uses only tokens.
- `packages/frontend/src/menu/MouthMark.tsx` — the logo mark
  ([naming.md](naming.md) "The logo"), inked from the tokens: banding in
  `neon-violet`, the throat in `mouth-glow`, glow per the recipe above.
- `packages/frontend/src/game/palette.ts` — already transcribes
  [art-direction.md](art-direction.md); chrome constants there should match
  this doc's tokens (`UI.background` = `abyss-void`, `UI.glass` =
  `abyss-glass`, `UI.threat` = `neon-red`, …). It also carries the two type
  voices for canvas text (`FONT_DISPLAY`, `FONT_DATA`), because Pixi cannot
  read CSS custom properties: the display voice belongs to title-weight
  elements only — the verdict banner, panel title strips, and the strip's
  `SIG` and map name ([ui-ux.md](ui-ux.md) §12.5) — and every readout stays
  in the data voice. The selection card's name is in the body
  face ([ui-ux.md](ui-ux.md) §12.5).

- `packages/frontend/src/game/hudDress.ts` — the glass's inks and the four navies' tints,
  rims, corners, bends and faces, one table for the canvas HUD and the DOM panels, and the
  port's beside them (`PORT_DRESS`). `App.css`'s "The menus' glass" is the menus' wells.

When this doc and the code disagree, one of them is wrong — say which one you
are changing and why.

## Related

- [art-direction.md](art-direction.md) — world palette, silhouette law, the
  Asymmetric Fidelity Law this style enforces
- [ui-ux.md](ui-ux.md) — HUD layout and Echo Layer readability requirements
- [factions.md](factions.md) — full faction visual identity sheets
- [naming.md](naming.md) — logo and title treatment
- [systems-echo.md](systems-echo.md) — the mechanics the glow rules encode
- [habitats-art-brief.md](habitats-art-brief.md) — the inhabited places drawn under
  these tokens and the world-light rules, including the Lid ceiling haze that was tried
  against them and refused, so the families stood as four until the ore trace (#1555)
