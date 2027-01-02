# Echoes of the Abyss — Art Direction Guide

*(Industrial, claustrophobic, pressure-scarred — but fully original. Dieselpunk meets abyssal sci-fi.)*

## Visual Identity Overview

The art direction should communicate three things instantly:

1. **Depth** — crushing pressure, darkness, bioluminescent life
2. **Industry** — welded steel, pipes, ballast tanks, cavitation scars
3. **Conflict** — factions with distinct philosophies expressed visually

## Two layers, two laws

*Decided by the owner in session on 11 November 2026, for
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637) and
[#1694](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1694). The lit world layer was
built behind a setting a step at a time, as a quality named High beside a plainer Low, and the
owner accepted its first step
on 19 November 2026
([#1801](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1801)):
[What is built at High](#what-is-built-at-high) lists what is drawn and what is accepted.
The owner accepted it whole on 21 December 2026
([#2175](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2175)), and on 30 December 2026
made it the game's one graphics standard ([graphics-standards.md](graphics-standards.md) gate 6).
Low went with the setting. High is still the standard's name below, and what a record here says of
Low is what that quality drew until then. The campaign board's chart alone is unlit, and every rule
released below still binds it. Limits 5 and 7 were the author's, written to carry the decision out, and
the owner confirmed both on the same day
([#1798](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1798)). Limit 6 has
been read twice. On 11 November 2026 a mark carried a plate, and on 19 November 2026, on
the named GPU's frames, the owner took the plates away: a mark stands bare
([A mark on the lit world](#a-mark-on-the-lit-world)). Its wording below is the author's,
written to carry that out. On 13 November 2026 the owner read limit 2 for a model in the
world pass ([A model in the world's light](#a-model-in-the-worlds-light)). On 22 November
2026 the owner read the tactical layer's law for the survey ink: at High it fades by the
water over the ground it lies on ([The crater from above](#the-crater-from-above)). On
28 December 2026 the owner read it for a lost own hull: its last two seconds are drawn
([UI FX](#ui-fx)). On 30 December 2026 the owner picked the same for an own mine or depth
charge going off ([UI FX](#ui-fx)). On 2 January 2027 the owner picked a storm drawn in the water
over the red tint and the rings that stood for one ([A storm](#a-storm)).*

The owner turned the look down three times in two weeks. Three proposed designs "seem
lifeless" (26 October, #1637). The free-water slice was "a map editor, not an ocean" on
4 November and not met again on 6 November (#1694), with every evidence row passing.
That slice was built inside rules that hold the ground at 5–10% luminance and refuse
light shafts, hue in the water and any new full-screen pass
([free-water-slice.md](free-water-slice.md) §9), under a canvas that adds no bloom and no
shadow. Those rules were written for the chart, where a dark ground is what lets a mark
read, and were carried into the conn view's world. The [Lighting](#lighting) list below
asked for volumetric fog, bioluminescent light and flickering lamps from the first draft.
This decision returns to it.

The picture is two layers, and each now has its own law.

| Layer | What is on it | Its law |
| --- | --- | --- |
| **Tactical layer** | Rungs 4 to 7 of the ladder ([map-visuals.md](map-visuals.md) §5): survey ink, map furniture, instruments and agents. That is every mark, ring and glyph, public life's field marks and stipple, contacts at every tier, own lamps with their halo and collar, the scope and the Pixi HUD | Unchanged by the lit world: no mark, ring, lamp or glyph is drawn differently for it. Glow is loudness, hue is the faction's, fidelity is asymmetric and the glance test holds ([graphics-standards.md](graphics-standards.md) gates 3, 4, 5 and 7). A mark stands bare on the lit world, and the glance test is asked of it there (limit 6). Five things the lit world moved, each by the owner's call. The survey ink fades by the water over the ground it lies on, as that ground does ([The crater from above](#the-crater-from-above)). An own hull's ground shadow takes the hull's shape ([A hull's shadow on the ground](#a-hulls-shadow-on-the-ground)). A lost own hull or building goes dark and thins away over two seconds ([UI FX](#ui-fx)). An own mine or depth charge that has gone off gives way to its blast, whose bubbles are drawn on the canvas ([UI FX](#ui-fx)). And a storm's tint and the rings inside it give way to the storm, and its rim stays ([A storm](#a-storm)). Those two are in development |
| **World layer** | Rungs 1 to 3 and world light: the water, stone and ground, flora, the modelled bodies of public life with their light, and the surfaces of hulls, structures, props and landmarks | Lit, inside the limits below. On the campaign board's chart, every rule as written before them |

### What the world layer may do at High

- **Take light and cast shadow.** The ground, the stone and every surface are lit by the
  scene's lights and shadow one another. The ground stops being a baked chart under lit
  models.
- **Carry light sources of its own.** The Lid's scattered glow from above, bioluminescent
  flora and the bodies of public life, vents and civic lamps are world-owned, each in its
  own token (limits 3 and 4 below). The searchlights, work lights and floodlights of the
  player's own hulls and structures are agent light: they keep their navy's glow and
  answer gate 3 (limit 5). Either kind may pool on the ground and scatter in the water as
  a visible volume.
- **Carry hue in the water**, and only the hue of the biome under it. Hue is biome and
  biome is propagation factor ([map-visuals.md](map-visuals.md) §6), so water that wears
  its biome's hue tells the player the same truth the ground does. Depth still darkens
  it. Open water's hue is the one other: it stands behind the map's ground, and far ground
  melts into it, by the owner's call
  ([#2361](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2361)).
- **Spend full-screen passes**: bloom, grading, ambient occlusion and whatever else gate
  6's frame time holds.
- **Move smoothly**, light included. The 5 Hz grid is the instruments' cadence, not the
  world's. A smooth light on the ground was refused because it read as an agent
  ([style-neon-noir.md](style-neon-noir.md) "World light", rule 3). In the lit world an agent is
  told by its mark: an own hull by its faction hue and collar as well, and a creature
  contact by the form [map-visuals.md](map-visuals.md) §8 holds against public life. No
  world-owned light takes an agent's token or answers activity, and no contact casts light
  (limits 2 to 4 below), so light moving on the ground is never an enemy's.

### What binds both layers

1. **No sun below the Lid.** The canon is unchanged ([world.md](world.md)), so there are
   no sunlit shafts and no caustics ([Shallow caustics](#shallow-caustics--spec)). Light
   from above is the Lid's glow, from everywhere and nowhere in particular.
2. **Nothing unresolved is drawn.** Light, shadow, wake and silt come from the world and
   from the player's own force. A contact casts none of them, and an enemy's lamp lights
   nothing: light from a contact would draw more than its tier resolves (gate 5). A
   contact's model is drawn whole in the tactical pass, so its body
   hides no light from the ground and feeds no bloom.
3. **Faction and interface hues are reserved.** World light and the water keep their own
   tokens, away from the neons ([style-neon-noir.md](style-neon-noir.md) "World light",
   rule 5). A new source or a water hue takes a token there before it is drawn (gate 4).
4. **World-owned light is not an instrument.** It is placed by the map, identical for
   every client, and never answers activity, occupancy or proximity (the same section's
   rule 4). Water an own hull stirs to light, a wake behind it or a flare where its own
   ping passes, is that hull's own light and not the world's, so limit 5 binds it and
   this one does not. A contact stirs none (limit 2). The owner's call of 29 November
   2026 ([#1862](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1862)); no
   such light is built or specified yet.
5. **Own light never contradicts gate 3.** Light an own hull throws on the world reads no
   louder than its lamps say. A hull on Silent Running does not floodlight the seabed.
   The converse is open: world-owned light falls on an own hull as it falls on stone. A
   lantern's glow on a passing keel says only that the keel passes a lantern — nothing of
   the hull's loudness is in the term, and a hull on Silent Running in that reach takes
   exactly the light a loud hull takes. So of what the world draws, loudness still moves
   only the hull's own lamps, halo and collar, and the HUD's SIG readout says the number
   outright besides ([A lantern lights what passes it](#a-lantern-lights-what-passes-it)).
   One plate goes with them, by the owner's call of 24 December 2026
   ([#2309](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2309)): the
   Consortium's paint, which its hull's own lamps light. It dims as they
   dim below the hull's rest and is never brighter than at rest
   ([The Consortium's hull finish](asset-prompts-3d.md#the-consortiums-hull-finish--spec-2296)).
6. **The tactical layer reads over the lit world.** A mark stands bare: nothing is drawn
   under it to hold the world's light back. The Lid's glow lights no ground paler than
   the palest the ladder weighs, so over ground the Lid alone lights each tactical rung's
   floor reads as the ladder has it, in all four palettes. Over a pool, a volume or the
   bloom nothing holds that by construction. Gate 7's questions are asked of the lit
   frame, and a light a mark cannot be read over is too bright or too busy
   ([A mark on the lit world](#a-mark-on-the-lit-world)).
7. **No blur over play.** Depth of field and motion blur stay off the playfield while the
   player commands. Reduced motion and the colour-vision palettes bind the lit world as they
   bind the HUD.

### What it releases at High

| Rule | Where it is written | At High |
| --- | --- | --- |
| The ground sits at 5–10% luminance inside an 85–90% darkness budget | [style-neon-noir.md](style-neon-noir.md) principle 1 and "World light", rule 2; [map-visuals.md](map-visuals.md) §3 and §5, rung 3 | Released |
| The conn canvas keeps at least 95% of its pixels under 10% encoded luma | [Lamp halo — SPEC](#lamp-halo--spec), "Darkness" | Released. The halo still costs no more than 1.5 points against its own off frame |
| Light is loudness: the brighter something burns, the louder it is | [style-neon-noir.md](style-neon-noir.md) principle 3; [map-visuals.md](map-visuals.md) §6 | Narrowed to the tactical layer: an agent's lamps, halo and collar. World light is not loudness |
| World light is points and seams, never area glow, with the vent ember as its ceiling | [style-neon-noir.md](style-neon-noir.md) "World light", rules 1 and 2 | Released, save rule 1's sentence that keeps terrain light out of the lamp halo's source. Limits 3 and 4 above still hold |
| World light is static or on the 5 Hz grid | The same section, rule 3 | Released. Limits 2 to 4 above are what keep it from reading as an enemy |
| The canvas pass adds no bloom, shadows, camera effects or geometry, and the lamp halo is the one full-screen pass | [Shared model lighting](#shared-model-lighting--abyss-render-stack) below; gate 3 | Released. Gate 6's frame time is the bound |
| The water is one blue, luminance only | [Reading the Water](#reading-the-water); [map-visuals.md](map-visuals.md) §5, rung 1, and §6 | Hue released, as the hue of the biome under it. Depth still darkens |
| No light shafts, hue in the water, new full-screen pass or glow on terrain | [free-water-slice.md](free-water-slice.md) §9, "Water medium" | Released: shafts from the world's own lights, the water wearing its biome's hue, a full-screen pass and glow on terrain. Kept: no sun, no caustics, and no effect that rotates with the projection (gate 8) |
| "No new neon, sunlight, cinematic blur or full-detail enemy fleet" | [visual-reboot.md](visual-reboot.md) §1 | A lit world is licensed. New neon, sunlight, blur over play and the enemy fleet stay refused |
| A count of draw calls and triangles a frame | Gate 6 | Replaced by a frame time |

Three options were written. **Refine inside the existing rules** was tried three times
and refused each time. **Release the rules on both layers** would let glow stop meaning
loudness, which is the game's argument ([graphics-standards.md](graphics-standards.md)
gate 3). **Two layers** is taken: the world may be lit because the tactical layer keeps
every law that makes it readable.

This section sets no number. A look's values are written here from the first frame the
owner accepts, not before it, and the `dev-loop` skill's "Look work" is the loop that
builds toward that frame. The slice, its renderer work and its assets are tracked on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

### What is built at High

*Accepted whole on 21 December 2026, and the one graphics standard since 30 December 2026
([graphics-standards.md](graphics-standards.md) gate 6). It was built a step at a time.
**Four steps were accepted first**, each by the owner in
session on 19 November 2026, on the named GPU's frames. **Step 1**
([#1801](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1801);
[issue-1801](screenshots/issue-1801/README.md)) is the lit ground and stone, the water as
a medium, the world's own sources and the chain
([Step 1's numbers](#step-1s-numbers--spec)). **An own model in the world's light**
([#1814](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1814)), **a navy's
surface** ([#1811](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1811), its
two faults mended by
[#1844](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1844)) and **an own
hull's searchlight** ([#1836](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1836))
are the other three. The numbers of all four are SPEC, each printed by the section that
owns it. **A manta**
([#1867](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1867)) was accepted
on 24 November 2026, on the named GPU's Close frame, and its numbers are SPEC too.
**A hull's shadow on a hull** ([#1928](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1928)) and **life by depth band** ([#1939](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1939): a jelly as
a lantern, the far bloom and the comb jelly) were accepted on 13 December 2026, on the
named GPU's frames of [#2050](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2050), and their numbers are SPEC too. So is the
offset that turned a rock's cast edge to grain ([#1888](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1888)), accepted on 17 December 2026,
which adds no number. **Seven more steps** were accepted on 17 December 2026, on the
named GPU's frames of [#2176](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2176)
([issue-2175](screenshots/issue-2175/README.md)): a searchlight on a standing prop, a
structure's light on its approach, a lantern's light on what passes it, life in the
world's light, the vents at work on every map, snow in a beam and the crater from above.
Their numbers are SPEC too, each printed by the section that owns it. **The searchlight
look** was accepted on 20 December 2026, on the named GPU's frames of
[issue-2185](screenshots/issue-2185/README.md), which draw #2177's lamps and #2186's one
beam a hull, and of [issue-2197](screenshots/issue-2197/README.md): a beam starts at a lamp the model draws
([#2177](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2177)), a hull throws
one ([#2186](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2186)), a hull
stands in its own beam ([#2185](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2185))
and a Harvester's is a work light
([#2197](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2197)). Its numbers
are SPEC too, but for the lamps no hull throws. **The last two steps**, a deep fish's
photophores as light ([#1857](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1857)) and a standing prop's
shadow in a beam ([#1927](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1927)), were accepted on
21 December 2026, on the named GPU's frames of
[#2202](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2202)
([issue-2175](screenshots/issue-2175/README.md#the-two-steps-never-called)), and with them
the slice whole. #1857's numbers are SPEC too; #1927 adds none. **Light and shade round a
hull** ([#2216](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2216)) was accepted
after the slice, on 22 December 2026, on the named GPU's frames of
[issue-2216](screenshots/issue-2216/README.md#the-named-gpus-run): the rig falls with
depth, a source lights a hull beside it, and a hull's ground shadow has its shape. Its
numbers are SPEC too, but for two limits no frame shows. **Long ridges among the dunes, and
cracked vent floors** ([#2247](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2247))
were accepted on 23 December 2026, on the named GPU's frames of
[issue-2247](screenshots/issue-2247/README.md#the-frames), and their numbers are SPEC too.
**The Directorate's and the Knights' hull finishes**
([#2248](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2248),
[#2255](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2255)) were accepted the same day,
with the surface each wears ([A navy's surface](#a-navys-surface)). The
Directorate's shells went to satin on 24 December 2026
([#2297](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2297)), accepted on
[that GPU's frames](screenshots/issue-2248/step-3/README.md#on-the-gtx-1070).
**The Commune's growth zones**, on its hulls and its structures
([#2280](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2280)), and **the
Directorate's lapped shapes** (#2248) were accepted on 24 December 2026, on the named GPU's frames of
[issue-2280](screenshots/issue-2280/step-1/README.md#on-the-gtx-1070) and
[issue-2248](screenshots/issue-2248/step-2/README.md#on-the-gtx-1070). So was **the Knights' cut**
([#2272](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2272)), on those of
[issue-2255](screenshots/issue-2255/step-2/README.md#on-the-gtx-1070), for the eleven hulls it goes to.
The ten after the pilot were each accepted on frames of their own: the
[five that fight](screenshots/issue-2255/step-2/fighting/README.md#on-the-gtx-1070)
([#2273](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2273)) and the
[five that support them](screenshots/issue-2255/step-2/support/README.md#on-the-gtx-1070)
([#2274](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2274)).
So was **the Consortium's working yellow**, on its hulls and its yards
([#2296](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2296)), with the paint that dims while a
hull is silent ([#2309](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2309)), on the frames of
[issue-2296](screenshots/issue-2296/step-2/README.md#on-the-gtx-1070).
**Ribs on a worn wall** ([#2424](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2424))
were accepted on 28 December 2026, on the named GPU's frames of
[issue-2424](screenshots/issue-2424/gpu/README.md), and their numbers are SPEC too.
**A lost own hull going dark** ([#2259](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2259))
was accepted on 28 December 2026, on the named GPU's frames of
[issue-2259](screenshots/issue-2259/gpu/README.md), and its numbers are SPEC too
([UI FX](#ui-fx)).
The numbers left TUNABLE in `HIGH_GRAPHICS` (`packages/shared/src/constants.ts`) are each marked so where they are
printed.*

A match's frame draws the one scene as two layers
(`packages/frontend/src/game/highFrame.ts`):

1. **The world pass** draws the world layer, the cladding of the player's own models
   with it, into a linear half-float target with the canvas's four samples. Nothing in
   it is tone-mapped, so its light stays
   scene-referred. A fragment there only loses light to the water.
2. **The scatter pass** draws what the world's own sources and the own hulls'
   searchlights scatter in the water, against the world's depth, at half the frame's
   size. The dust of [an arch's fall](sorrowgate-arch-study.md#the-dust-of-the-fall) is
   drawn there too, while any is aloft, and so is the silt an own blast throws
   ([UI FX](#ui-fx)). While a storm is awake in the frame its bank is drawn beside it, in a
   pass of its own at the same size ([A storm](#a-storm)).
3. **The chain** runs at half the frame's size and smaller: ambient occlusion off the
   world's depth, then the frame's light over a soft threshold, spread down four levels
   and back as bloom.
4. **The composite** is one full-screen draw to the canvas. It sums the world's light,
   occluded, the water's own light by how much of each pixel the water took, the sources'
   volumes and the bloom. It grades the sum and runs the tone curve, and lays the world's
   depth so the world hides the next pass. While an own blast lights the frame it is another
   program, which adds the blast's light and bends the world behind its front
   ([UI FX](#ui-fx)). While a storm is awake in it there is a third, which draws the storm as
   well ([A storm](#a-storm)).
5. **The tactical pass** draws everything else on the canvas, each material under its own
   curve and the fog. Every lamp is drawn here, and
   so is a contact's model, whole. The survey ink is drawn here,
   as a layer of its own over the lit ground, and fades by the water over that ground
   ([The crater from above](#the-crater-from-above)). The lamp halo and the chromatic split
   follow as they always have. The chain runs before this pass, so no
   mark, ring or lamp is occluded, spread or graded.

Built so far:

- **The ground and the stone are lit by the Lid's glow.** It is light from the whole
  water above, in the `lid-glow` token ([style-neon-noir.md](style-neon-noir.md) "World
  light"): a surface takes it by how far it faces up and from no quarter, since there is
  no sun below the Lid (limit 1), and the water above the ground takes it with depth, so
  depth still darkens. The albedo is each biome's fill and the stone, lifted by one gain
  so their hues and their order hold. The slope and the darkening at a cliff's rim, its
  lee and a stone's scour come from the seabed bake. The glow's level stands at its
  bounds: the palest ground it lights is within a tenth of the palest ground the ladder
  weighs, so a mark over ground the Lid alone lights reads as the ladder has it (limit 6),
  and just under the bloom's knee, so it spreads nothing.
- **The silt is relief, not paint.** Its dunes, ripples and scours
  ([Silt detail and seated stones — SPEC](#silt-detail-and-seated-stones--spec)) were first
  painted, as a hillshade from the bake's key light. The lit
  ground takes the three as hollows instead: a dune's trough and the foot of its
  lee, a ripple's lee and a scour each lose a share of the water above them, by their
  biome's own strength, and the ground in them takes that much less of the Lid's glow
  and of a pool. Nothing reads a heading, since the glow has none (limit 1), and nothing
  lifts: a crest takes what level ground takes. The grain stays the silt's own colour.
  The free-water study's ground carries the relief too. That relief is a
  few long ridges over a low swell of the dunes, and a Thermal Vein's floor is cracked
  ([Long ridges and cracked basalt](#long-ridges-and-cracked-basalt)).
- **The relief runs under a ground shadow.** A hull's height above its own shadow is its
  depth ("Depth is drawn, not implied", below), and a dune's trough stands as dark as a
  shadow. On 13 November 2026 the owner took a hold: level ground under each own shadow,
  so that a shadow read apart from a trough. On 19 November 2026, on the named GPU's
  frames, the owner took it away again
  ([#1801](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1801), D3), so a
  shadow lies on the silt as the silt is. What the hold cost was a patch of level ground
  under every hull, about 3 of 255 paler than the troughed ground round it.
- **The water is a medium.** It keeps the depth ramp's brightness
  ([Reading the Water](#reading-the-water)), carried through the grade and the curve, and
  wears the hue of the biome under the water its light comes from, in that biome's water
  token. A pixel takes that light by what the swim cost its own. Past the map's edge there
  is no biome, and the hue eases from the edge's to open water's over 250 m, the one cell
  it takes between two biomes ([#2267](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2267)).
  The water behind the map, over the horizon and under the near edge, is open water too, in
  its hue. Far ground eases to that hue as the swim takes the last fifth of its own light,
  so it melts into the water it stands against. An eye under the surface looks through the
  map's water before that. Level with it the water behind wears the mean hue of the biomes
  along the line, and by 14.5 degrees above or below it is open water's
  ([#2361](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2361)).
  The wall under a map's edge is that water too: it gives no light of its own and is drawn
  as the water behind it, so no band hangs under the edge line and no line stands at its
  foot. It still hides what lies under the ground. The owner picked it over the dark wall Low drew on
  26 December 2026, from software frames, and accepted it on 27 December on the named GPU's
  ([#2374](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2374);
  [issue-2374](screenshots/issue-2374/gpu/README.md)).
- **The world's own sources light the world.** The vent embers, the civic lamps and each
  prop that carries a licensed family stand as lights in their family's token. Each pools
  on the ground and scatters in the water as a volume that stops at the ground. They are
  placed by the map alone and answer nothing a match does (limits 2 to 4). A pool lifts
  the ground as far as its light reaches, and a mark over one stands bare (limit 6).
  Where glows of one family gather in the water they are held to about one and a half of
  that family's sources: each is dimmed by as much as it and the ones round it are over that
  at its place. So a grove or a row of kelp stands in lit water and not in one pale cloud.
  What they put on the ground and on a hull is not held, and neither is a resource field's
  ore: its beds together are the glow a player finds the field by. The owner took the hold
  on 26 December 2026, beside the glow as it was and one source's worth
  ([#2366](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2366);
  [issue-2366](screenshots/issue-2366/held/README.md)).
- **Ambient occlusion, bloom and a grade.** The ground round a point hides part of the
  world's own light from it, the Lid's glow and the pools on the ground with it. For the
  glow that is the one shadow a light with no direction casts. Bloom
  spreads only what stands over the brightest ground the glow lights, so a source blooms
  and the ground does not. The grade puts a little weight into the darks and a little
  chroma back.
- **The props** draw in the world pass under the shared rig. Their additive clouds, the
  haze and the sift, stay in the tactical pass. A chimney's breath does not: it is
  lit smoke in the world pass ([The vents at work](#the-vents-at-work)).
- **A navy's cladding wears a surface**
  ([#1811](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1811)), the
  Commune's four materials first. Below.
- **An own model's cladding is lit by the world**
  ([#1814](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1814)). Below.
- **An own hull throws a searchlight, and it casts a shadow**
  ([#1836](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1836)). Below.
- **An own hull's beam starts at a lamp its model draws**
  ([#2177](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2177)), and it throws
  one, from its bow ([#2186](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2186)).
  The owner sent back a beam from each lamp
  ([#1845](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1845)) on
  17 December 2026 and decided one a hull for now on 18 December. Accepted on
  20 December 2026, with a hull in its own beam and a Harvester's work light. Below.
- **An own dock or yard throws one light from a working fixture**
  ([A structure lights its approach](#a-structure-lights-its-approach)). Accepted on
  17 December 2026.
- **A hull or a structure in a beam casts a shadow, drawn from the lamp**
  ([#1928](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1928)). Accepted on
  13 December 2026. Below.
- **The crater's life stands in the world's light, its fry carry their own, and its
  jellies are lanterns**
  ([#1837](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1837)). Accepted on
  17 December 2026, the jellies as lanterns on 13 December 2026 (#1939). Below.
- **The crater stands one vent stand, and its chimneys breathe lit smoke** (#1837).
  Accepted on 17 December 2026. Below.
- **Every map's chimneys breathe that smoke**
  ([#1853](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1853)). Accepted
  on 17 December 2026. Below.
- **A river of 120 lanterns drifts far out over the crater's bowl**
  ([#1859](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1859)). Accepted on
  13 December 2026 (#1939). Below.
- **Six comb jellies glow under the Shelf's 400 m line, the deep body**
  ([#1858](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1858)). Accepted on
  13 December 2026 (#1939). Below.
- **A lantern lights what passes it: an own hull's cladding, a body of the crater's
  life, and a neighbouring lantern's skin**
  ([#1861](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1861)). Accepted
  on 17 December 2026. Below.
- **The fine snow inside an own hull's beam is lit**
  ([#1855](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1855)). Accepted
  on 17 December 2026. Below.
- **From the survey dolly the free-water crater stands under its own water and its own
  walls' shade, on ground that runs on past the map's edge** ([#1891](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1891)).
  Accepted on 17 December 2026. Below.

Standing props receive an own hull's beam
([A searchlight on a standing prop](#a-searchlight-on-a-standing-prop)), accepted on
17 December 2026, and shadow it, accepted on 21 December 2026
([#1927](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1927)).

#### Step 1's numbers — SPEC

*Promoted on 19 November 2026 with the owner's acceptance
([#1801](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1801)), from the
frames taken with neither plate nor hold.* `HIGH_GRAPHICS` in
`packages/shared/src/constants.ts` holds each, and
`packages/frontend/test/highSpec.test.ts` holds this table to it. A number moves here
first, then there. Light is in the renderer's linear units, where the shared rig's key
gives 1.8 face on. `WATER.EDGE_M` came later: on 25 December 2026 the owner took it of
three widths, from the named GPU's frames
([issue-2267](screenshots/issue-2267/README.md#how-wide-the-ease-should-be)). The three
rows under it came the same day, when the owner had far ground melt into the water behind
a map ([issue-2361](screenshots/issue-2361/README.md)). One of the three stays TUNABLE.
`WORLD_LIGHT.VOLUME_HOLD` came on 26 December 2026, the owner's pick of three levels on that
GPU ([issue-2366](screenshots/issue-2366/held/README.md)).

| What | Constant | Value |
| --- | --- | --- |
| The world pass's samples | `SAMPLES` | 4 |
| Exposure before the curve | `EXPOSURE` | 1 |
| The Lid's glow on level ground at the Lid | `LID.IRRADIANCE` | 3.3 |
| Depth over which the water above takes the glow to 1/e, metres | `LID.FALLOFF_M` | 3000 |
| What a vertical face keeps of the glow | `LID.HORIZON` | 0.3 |
| Linear luminance the palest biome fill is lifted to as an albedo | `GROUND.ALBEDO_LUMINANCE` | 0.2 |
| Share of a fill's chroma the albedo keeps | `GROUND.ALBEDO_SATURATION` | 0.6 |
| Gain on the baked slope the light reads | `GROUND.RELIEF_GAIN` | 8 |
| How fast a hollow of the silt loses the water above it | `GROUND.HOLLOW` | 7 |
| Reaches along a sight line to the water whose hue a pixel wears | `WATER.HUE_REACH` | 0.8 |
| How far past the map's edge the water's hue takes to ease to open water's, metres | `WATER.EDGE_M` | 250 |
| Share of its own light the swim has taken from ground where its hue starts to ease to the water behind it | `WATER.FAR_LOST` | 0.8 |
| How deep the eye stands before the murk round it is whole, metres (TUNABLE, no accepted frame shows it) | `WATER.MURK_DEPTH_M` | 150 |
| How far off level that murk reaches, as the sine of the angle | `WATER.MURK_RISE` | 0.25 |
| Ambient occlusion's radius, metres | `AO.RADIUS_M` | 45 |
| Radii inside which ground counts whole, and past which not at all | `AO.FALLOFF` | 0.6, 1.4 |
| Gain on what the occlusion's taps found hidden | `AO.GAIN` | 2 |
| Share of the occlusion taken | `AO.STRENGTH` | 0.7 |
| Bloom's threshold | `BLOOM.THRESHOLD` | 0.15 |
| Bloom's knee | `BLOOM.KNEE` | 0.05 |
| Share of the spread light added back | `BLOOM.INTENSITY` | 0.6 |
| The grade's slope, a channel | `GRADE.SLOPE` | 1, 1, 1 |
| The grade's offset, a channel | `GRADE.OFFSET` | 0, 0, 0 |
| The grade's power, a channel | `GRADE.POWER` | 1.06, 1.03, 1 |
| The grade's saturation | `GRADE.SATURATION` | 1.12 |
| Sources a ground draws at most, a wall's reef apart ([below](#environmental-shapes)) | `WORLD_LIGHT.MAX` | 192 |
| Past it, the side in metres of the square of map that keeps its brightest source of each family, before the brightest of the rest fill the cap ([#2373](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2373); brightest first over the whole map before) | `WORLD_LIGHT.FAIR_M` | 750 |
| Light a source scatters in the water against its light on the ground | `WORLD_LIGHT.VOLUME` | 0.2 |
| How fast a volume's light dies from its source out | `WORLD_LIGHT.VOLUME_FALLOFF` | 24 |
| What the volumes gathered at one source are held to, in sources of its family | `WORLD_LIGHT.VOLUME_HOLD` | 1.5 |
| Share of a source one vent ember is | `WORLD_LIGHT.EMBER_SHARE` | 0.2 |

The world's own sources, a family a row: the light level ground takes directly under
one, how far its pool and its volume reach, and how high over the ground it stands.

| Family | `POWER` | `RADIUS_M` | `HEIGHT_M` |
| --- | --- | --- | --- |
| `vent` | 8 | 160 | 25 |
| `flora` | 4 | 120 | 35 |
| `crystal` | 4 | 110 | 20 |
| `ore` | 1.5 | 70 | 12 |
| `civic` | 6 | 140 | 15 |

`FRAME_GPU_MS`, gate 6's 8 ms, is [graphics-standards.md](graphics-standards.md)'s. Of
the three blocks after step 1's, `HULL_LIGHT`, `HULL_SURFACE` and `SEARCHLIGHT` are SPEC
too, each printed by the section below that owns it and held by the same test.

#### A model in the world's light

*Accepted. The owner accepted this step's look in session on 19 November 2026, on the
named GPU's frames
([#1814](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1814);
[issue-1814](screenshots/issue-1814/README.md)), and its numbers are SPEC, below. The
owner took three calls for it in session on 13 November 2026, each from options written
with the first frames. One of them, that no plate holds a model, went with the plates on
19 November 2026 ([A mark on the lit world](#a-mark-on-the-lit-world)).*

The world pass draws the cladding of the player's own hulls and structures: every opaque
material that is no lamp. So the water takes a hull's light as it takes the ground's, and
the occlusion, the bloom and the grade reach it.

- **The rig stays, and the world's light is added to it.** The other reading dropped the
  rig's key and rim, since there is no sun below the Lid (limit 1): a hull went darker
  and flatter until the own searchlights land. The props keep the rig in this pass, and a
  hull keeps it with them. Beside it a face takes the two lights the ground takes. The
  Lid's glow is the ground's own function of it: by how far the face looks up and by the
  water over it, so a hull that dives darkens as the ground under it does. The pools
  reach it from below: a hull takes what the sources put on the ground under it, by how
  far over that ground it hangs and by how far a face looks down: all of a hull's share
  on a keel, a quarter on a flank and none on a back, so the light shapes the hull. A
  keel over a vent field goes amber and its back does not. That share is well short of
  the ground's, since a hull that outshone the ground under it would read as loud
  (gate 3). Both are added as indirect light, so a navy's
  surface shades them with the rest, and again as what a face mirrors, so a metalled
  plate answers them. The rig falls with depth, and a source lights a hull
  beside it as well as over it (the next two sections).
- **The ink and its register do not move.** Colour is never written: hue is the
  faction's (gate 4), and each material keeps the brightness the recolour gave it
  against its model's brightest. The light is the world's own, placed by the map and the
  same for every client (limits 3 and 4).
- **A lamp stays in the tactical pass**, with a blended material such as a haze. Its
  hue, its strength and its halo are gate 3's, and the world's depth
  hides it.
- **A contact's model is not in this pass.** A live Tier-4 track stands as its model
  ([map-visuals.md](map-visuals.md) §5), on a plain template under the rig alone, whole in
  the tactical pass. In the world pass its body would hide the Lid's glow from the
  ground beside it and feed the bloom, and a contact casts neither shadow nor light
  (limit 2). The other reading counted both as light received. Fidelity stays asymmetric
  (gate 5): the player's own navy is in the world's light and a contact is not.

An own model draws from a template of its own, so nothing a contact's draws is built, patched or
keyed differently: `packages/frontend/test/hullLight.test.ts` holds that and the split of the two
passes.

How much of each light a hull takes is SPEC, promoted on 19 November 2026 with the
owner's acceptance, at the values the accepted frames were taken with.
`HIGH_GRAPHICS.HULL_LIGHT` in `packages/shared/src/constants.ts` holds each, and
`packages/frontend/test/highSpec.test.ts` holds this table to it. A number moves here
first, then there.

| What | Constant | Value |
| --- | --- | --- |
| Share of the Lid's glow a face looking straight up takes, of what level ground takes at its depth | `HULL_LIGHT.LID` | 1 |
| Share of a pool's light a face looking straight down takes on a hull resting on the ground, of what that ground takes | `HULL_LIGHT.POOL` | 0.3 |
| Height over the ground at which that share has halved, drawn metres | `HULL_LIGHT.POOL_REACH_M` | 80 |

Read on those frames: a mark that crosses a hull's body reads over a hull a pool lights
(#1814, D2). Still open, since no frame has tested either: whether a hull's glint feeding
the bloom reads as loudness (gate 3, limit 5), and a second navy, since the crater seats
the Commune's three hulls alone.

#### The rig falls with depth

*Accepted on 22 December 2026, by the owner, on the named GPU's frames
([#2216](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2216);
[issue-2216](screenshots/issue-2216/README.md#the-named-gpus-run)).
Its numbers are SPEC: the table below and `HIGH_GRAPHICS.HULL_RIG`
(`packages/shared/src/constants.ts`) say the same thing, and
`packages/frontend/test/highSpec.test.ts` holds them together.*

The rig stands at one strength at every depth, and the Lid's glow on the ground does not.
So a hull that dives gained on the ground round it: by arithmetic its back takes 5 times
the light level ground does at 300 m and 7 times at 1,650 m. At High the rig's key and rim
now fall on an own model's cladding with the water over it, and that 7 is 6.

- **The rim keeps more than the key**, so the outline holds where the body darkens.
- **Neither goes out.** Dropping the rig was refused above, since a hull went flat.
- **A model takes one share**, a hull at its middle and a structure at its foot. Depth is
  drawn at 0.22, so a share taken point by point would light a Bastion's roof as if it
  stood 580 m over its own foot, and would move as the camera pulls back.
- **The ambient and the water's reflections stay**, and so does every light the world adds.
- **Props, life and a contact keep the whole rig.** The floors are set so that an own hull's
  darkest cladding still draws over the palest standing prop as it dives, and how far down
  turns on the face. A level back holds to about 1,950 m, past the foot of Mid-Water, and a
  face square to the rim to about 1,800 m. An upright flank on the key's side goes first,
  from about 1,300 m, and at 1,800 m it stands 5% under. A face neither light reaches never
  does. That is arithmetic on a matte face at 0.067, the foot of the recolour's register,
  against a prop's 0.06. It counts the Lid's glow, which a hull takes and a standing prop
  does not. It leaves out the pools, the sources, and any sheet or surface a navy wears.
  The rock under the Directorate's Vent Tap is drawn at 0.055, under that prop
  ([#2258](asset-prompts-3d.md#the-yards-in-their-ships-finish--spec-2258)): it is ground,
  and all that stands on it draws over. Under a contact's yard it draws under
  the prop at any depth. An own yard's takes the glow too, so its level top draws
  over the prop to about 700 m.

It is quiet where the fleet starts: a back loses 5% of its light at 300 m and 9% at 600 m.

| What | Constant | Value |
| --- | --- | --- |
| Share of itself the key never falls under | `HULL_RIG.KEY_FLOOR` | 0.55 |
| The same for the rim | `HULL_RIG.RIM_FLOOR` | 0.85 |
| Water over a model at which what is over the floor has fallen to 1/e, metres | `HULL_RIG.FALLOFF_M` | 1500 |

#### A hull beside a source

*Accepted on 22 December 2026, by the owner, on the named GPU's frames
([#2216](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2216);
[issue-2216](screenshots/issue-2216/README.md#the-named-gpus-run)).
It answers the frame the owner sent on 21 December 2026, in which the light "seems off on
and around the hull". Its numbers are SPEC, held to `HIGH_GRAPHICS.HULL_SOURCE` the same
way.*

A pool is the light on the ground straight under a hull. A hull off to one side of a vent
hangs over ground the pool hardly reaches, so it stood in its own colour beside a glow that
filled the water. So an own model's cladding also takes each of the world's own sources
from where the source stands.

- **The light is the glow's, not a point's.** What lights the hull is the lit water round
  the source, so the light is level inside a share of the family's radius and falls by the
  square of the distance past it. A metalled plate mirrors it as a sheen that wide, with no
  glint for the bloom to spread.
- **It reaches further than the pool.** A pool ends where level ground shows no more of it.
  A flank square to the glow still does: in the owner's frame a Light Scout hangs 164 m from
  a vent whose pool ends at 160.
- **It lands twice**, as a lantern's does
  ([A lantern lights what passes it](#a-lantern-lights-what-passes-it)). A navy's ink is dark,
  and a teal plate returns almost nothing of an amber light. So a share is the water's own
  scatter at the skin, never multiplied by the ink. It gathers where the skin is seen edge
  on. Spread evenly, it turned a whole flank the vent's colour and took the navy's (gate 4).
- **The pool stays**, as what the lit ground throws back up.
- **It says nothing of loudness.** The sources are the map's and the term reads no SIG, so a
  silent hull and a loud one take the same light (limit 5). A contact takes none, since its
  model is not in this pass.
- **It casts no shadow yet.** A source lights a hull through a thin wall, as its pool does.

Three ways to find a hull's sources were written. **The nearest few, picked a hull a frame**,
lost up to 95% of the light where sources crowd, and dropped one that still lit a long
hull's bow. **All of them in every fragment** needs more uniforms than a phone has.
**A list a plan cell**, baked once beside the pools, is taken: the sources never move, and a
fragment reads the few that can reach it.

| What | Constant | Value |
| --- | --- | --- |
| Share of a source's power a face square to it takes, inside its glow | `HULL_SOURCE.SHARE` | 0.5 |
| The glow's width, of the family's radius | `HULL_SOURCE.GLOW` | 0.375 |
| How far the light reaches, in the family's radii | `HULL_SOURCE.REACH` | 2 |
| How far the scatter wraps past the terminator | `HULL_SOURCE.WRAP` | 0.8 |
| Share scattered at the skin, on a face turned to the eye | `HULL_SOURCE.THROUGH` | 0.02 |
| The same, on a face seen edge on | `HULL_SOURCE.EDGE` | 0.2 |
| Cells of the list along one cell of terrain | `HULL_SOURCE.CELLS` | 4 |

#### A hull's shadow on the ground

*Accepted on 22 December 2026, by the owner, on the named GPU's frames
([#2216](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2216);
[issue-2216](screenshots/issue-2216/README.md#the-named-gpus-run)).
It answers the same frame. The owner took the soft edge as built on dark ground too, where
it is harder to find than the disc was. Its numbers are SPEC, held to
`HIGH_GRAPHICS.HULL_SHADOW` the same way. Two stay TUNABLE: with either limit taken off,
the accepted frames look the same
([issue-2216](screenshots/issue-2216/README.md#the-promotion-run)).*

A hull's height over its own shadow is its depth ("Depth is drawn, not implied", below).
That shadow was a flat black disc, and over lit water it painted a hard grey ellipse
across a vent's glow. An own hull and an own structure now shade the ground in
their own shape.

- **It stands straight under the hull** and leans from no light, so the depth still reads.
- **Its shape is the model's plan**, seen from straight above, at the size and heading the
  hull is drawn.
- **It softens and pales with height**, and never goes: the highest hull is the one whose
  depth most needs reading.
- **It multiplies what the canvas shows**, so ground, pool and glow darken in their own
  hue. It fades with distance as every mark does.
- **It is a mark and not a cast shadow.** The Lid's glow still has no direction. The
  shadow dims a glow standing in the water in front of the ground, which no hull overhead
  would, because the depth it draws has to read there too.
- **A contact keeps its disc**, and so does a shot. A shape under a contact would say what
  it is (limit 2).

Two ways to draw it were built. **In the world pass**, taking light from the ground alone,
is the truer one, and needs no exception to the tactical layer's law. It was faint over a
vent: with the ground under a scout wholly black, its shadow took 1, 7 and 16 of 255 off the
frame's red, green and blue. **On the canvas, over the lit world**, it takes 33, 17 and 11,
at the values below, and is the owner's call of 22 December 2026: a hull's depth has to
read wherever it hangs.

| What | Constant | Value |
| --- | --- | --- |
| Share of the canvas's colour left, on the ground and high over it | `HULL_SHADOW.LEFT` | 0.45, 0.6 |
| Height half way between the two, drawn metres | `HULL_SHADOW.HALF_M` | 120 |
| How far the edge spreads each side of the outline, the same two ways, metres | `HULL_SHADOW.SOFT_M` | 2, 14 |
| How much of the plan's half-width the edge may eat | `HULL_SHADOW.CORE` | 0.6 |
| Half-width it is held to at the far dollies, pixels | `HULL_SHADOW.MIN_HALF_PX` | 3 |
| The most a plan is widened to reach it, metres (TUNABLE, no frame shows it) | `HULL_SHADOW.GROW_M` | 5 |
| Ground over the hull's top across which the shadow goes, drawn metres (TUNABLE, no frame shows it) | `HULL_SHADOW.OVERHEAD_M` | 4 |
| Side of the field a plan is read into, pixels | `HULL_SHADOW.PLAN_PX` | 128 |

#### A navy's surface

*Accepted. The owner accepted this step's look in session on 19 November 2026, on the
named GPU's frames
([#1811](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1811);
[issue-1811](screenshots/issue-1811/README.md)), and its numbers are SPEC, below. Blender
is dropped for hero hulls with it. The owner chose the route in session on 13 November
2026: the surface is built before the step that lights a hull, and a hull wears it
without a layout.*

[#1802](screenshots/issue-1802/README.md) rebuilt one hull in Blender and baked a surface
onto it, and its control showed that surface carried most of the gain on the lit table at
the kit hull's own 2,652 triangles. A map a hull costs 2 MB. This is the cheap
route that record names: the relief belongs to the navy's material, is drawn once, and
tiles.

- **One image a navy material.** `tools/hull-models/surface.mjs` draws each from a row of
  the navy's `SURFACE` table (`tools/hull-models/factions/`), with no random number in
  it, and `npm run check:models` holds the committed image to the draw. Red and green are
  the relief's slope along the tile's two axes and blue is its height, so nothing in it
  is colour.
- **No model carries it and none is laid out for it.** A trim sheet's layout
  ([UV layout and trim sheets](#uv-layout-and-trim-sheets--spec)) packs a part's width
  into strake bands, which tile along a part and not across it, and it lays a grown body
  a triangle at a time. So a fragment reads the image by its own place on the model in
  metres, on the three planes of the model's frame, each weighted by how squarely the
  face looks down that plane's axis. The keel's axis is one axis of the image on the two
  planes that hold it, so a pattern can run square to the keel. The image's other axis,
  `v`, is the beam from above and from ahead and the height from the side. So the line
  where `v` is 0 is the model's centreline on a back, a bow and a stern, and its axis
  along a flank. A material is found by its navy and its own name. No GLB changed, and
  every model of the navy that carries the material wears its surface: all twenty-eight of
  the Commune's carry at least one of the four.
- **A flank reads a second image.** *Accepted on 19 November 2026, on the named GPU's
  frames ([#1844](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1844);
  [issue-1844](screenshots/issue-1844/README.md#on-the-named-gpu)).* Whatever a pattern draws along `v` 0
  came out along each flank at the hull's axis, where a hull has neither a back nor a
  keel. A pattern that draws there draws a second image without it, on the first one's
  scale, and the plane seen from the side reads that one. It costs no tap, and a pattern
  that draws nothing along `v` 0 has no second image.
- **A leaf reads none.** *Accepted on 24 December 2026 with the Commune's growth zones
  ([#2280](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2280);
  [issue-2280](screenshots/issue-2280/step-1/README.md#on-the-gtx-1070)).* The model's frame stands a line at
  constant `u` square to the keel, so a fin's rays crossed a raked blade, and #1844 turned
  each blade into a frame of its own to mend it. A Commune fin is a leaf now, and its veins
  are drawn on the navy's trim sheet, so a contact shows them too
  ([UV layout and trim sheets](#uv-layout-and-trim-sheets--spec)). A row that says `leaves`
  is level on a leaf's face and on its rim, told by the part's own layout. The owner's pick of
  23 December 2026 takes the rays accepted with the flank along with it. The call said so.
- **It leans the normal and shades the indirect light.** The slope
  tilts the shading normal. The height lifts and lowers the rig's ambient and environment
  light, and the world's with them
  ([A model in the world's light](#a-model-in-the-worlds-light)), about the surface's own
  mean, as a baked occlusion map touches indirect light
  alone ([Bevels and baked occlusion](#bevels-and-baked-occlusion--spec)). A lamp wears
  none, so gate 3 holds unaltered. It adds no pass, call or triangle.
- **A vein may be paler than its skin.** *Accepted with it (#2280).* A relief of 8 cm is under
  a pixel at every conn camera, so a vein that is only relief is a lean in the light and
  nothing a player can name. A row may name a `pigment`: two heights over the image's mean,
  and what the ink is multiplied by at each. It is one number times the ink, so hue stays the
  faction's (gate 4), and it takes the light the skin round it takes, so a vein in the dark is
  dark (gate 3).
- **It is an own model's alone.** A hull's surface is on the world layer
  ([Two layers, two laws](#two-layers-two-laws)), where no contact is, and a contact's model wears
  the finish under it: `packages/frontend/test/navySurface.test.ts` holds that.
- **A hull that brings a surface of its own keeps it.** A material with a normal map in
  its file wears no second one over it.
- **A pattern that leans is turned over to port.** *Accepted on 23 December
  2026 with the Knights' hulls ([#2255](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2255)).* Read
  by place alone, a line raked aft going out to starboard rakes forward going out to port, and
  the Knights are exact mirrors by law ([factions.md](factions.md#silhouette-law)). A row
  that says `mirror` is read at one place on both sides of the keel, and port turns the
  slope round. It costs no tap.
- **A ground edge runs along a hull's own creases.** *Accepted with it (#2255).* A blade is
  known by its edge, and a matte plate has none: a facet is one flat tone until the next
  begins. So a navy's table may name `edges`, and a material named there carries a thin line
  of its own ink, raised, along each convex crease. The crease is geometry, and the High
  template writes each corner's distance to the creases of its own flat face, so the line
  needs no image, tap or pass (`packages/frontend/src/game/groundEdge.ts`). A step under
  6 cm deep takes none. It multiplies the ink, so hue stays the faction's (gate 4). It is lit
  as the plate is and emits nothing, so it goes dark where the plate does (gate 3).
- **A worn edge is the same line, broken, and bare metal.** *Accepted on 24 December 2026 with the
  Consortium's finish ([#2296](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2296);
  [issue-2296](screenshots/issue-2296/step-1/README.md#on-the-gtx-1070)).* A hull rubs along its corners first. So where
  a row says `worn`, a noise fixed on the hull draws the line in and out from its crease and to
  nothing in places, and what shows is the grey under the finish and not the ink raised. It is on
  plate and on no fitting: a line round every patch is an outline.

*The Knights' surface was accepted on 23 December 2026, by the owner, on the named GPU's
frames of the hulls that wear it (#2255;
[issue-2255](screenshots/issue-2255/step-1/README.md#on-the-gtx-1070)).* The
navy's one division of a surface is "fine ceramic
panelling over the whole hull, seams tight" ([asset-prompts-3d.md](asset-prompts-3d.md), the
Responsory's block). So `satin_alloy` is laid in flat plates nine, six and three metres wide
by turns, swept a metre aft for each metre out. Each rises 2.2 cm a metre to a lip at its
after edge, and a brushed grain runs along the keel. The edge runs 18 cm either side of a
crease over 25° on the alloy, at 1.7 times its ink, and 14 cm on the crystal, at 2.2 times.
So the alloy's edge stands at 1.53 times the register, where the polished alloy stood whole.
The structures wear both since #2258, and the Bastion and the Foundry lay them at three
and a third times the size ([The yards in their ships'
finish](asset-prompts-3d.md#the-yards-in-their-ships-finish--spec-2258)). The finish under
both is a contact's too
([The Knights' hull finish](asset-prompts-3d.md#the-knights-hull-finish--spec-2255)). A cut
stone's table, `satin_table`, wears the crystal's edge, which draws a ring round it
([The Knights' cut](asset-prompts-3d.md#the-knights-cut--spec-2272)).

The Commune's four are the fields #1802 baked, said as tiles. `chitin_hull` is a leaf's
venation over growth lines: a midrib, laterals trailing aft from it, and a net of
veinlets between. The midrib is drawn where the image's `v` is 0, so it runs down the
back and the keel, and down the bow and the stern at the centreline. The owner took the
bow and the stern in session on 13 November 2026: the first cut drew it across them as a
band. A flank reads the skin's second image, which has no midrib. Its `v` 0 is the leaf's
margin, half a tile from the midrib: the laterals that came down off the back meet the
ones that came up off the keel there, each at its thinnest, and both trail aft as the
back's do. `growth_ridge` is a grain of rings square to the
keel, `spore_pod` a pored skin, and `algae_membrane` rays square to the keel over a fine web.
The rays were a fin's until #2280, and are a membrane body's now: a mantle, a sheath, a bay's
lip. The navy's block asks for "growth rings and living bioluminescent veins"
([asset-prompts-3d.md](asset-prompts-3d.md)); these veins emit nothing. Their heights are in
the navy's `SURFACE`, in metres (`tools/hull-models/factions/pelagia.mjs`), and were accepted on
19 November 2026 with [#1811](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1811).

*The skin's pigment was accepted on 24 December 2026, on the named GPU's frames of the hulls that
wear it (#2280).* `chitin_hull` draws at 0.92 of its ink up to 1.4 cm over the
relief's mean, which is over its growth lines and its net, and climbs to 1.75 of it at 6.3 cm,
which is a vein's own crest. The finish under it is a contact's too
([The Commune's hull finish](asset-prompts-3d.md#the-communes-hull-finish--spec-2280)).

*The Directorate's was accepted the same day, the same way
([#2248](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2248);
[issue-2248](screenshots/issue-2248/step-1/README.md#on-the-gtx-1070)).* It
is a beetle's wing-case, the insect half of a
block that asks for "insectoid, segmented crustacean forms": four low ribs a tile along the
keel, the ground between two of them scored once down its middle, and a rank of pits either
side of the score. One of its ribs stands along `v` 0, and it needs no second image: it is
one of a rank a rib's pitch apart, no taller than the next, so a flank shows ribs at its
axis as it does above and below it. One image serves both of the navy's shells, `shell_violet` and
`shell_black`, which are one skin in two colours. The structures wear it since #2258, and the
Bastion and the Foundry lay it at three and a third times the size ([The yards
in their ships' finish](asset-prompts-3d.md#the-yards-in-their-ships-finish--spec-2258)).
The finish it is worn with is a contact's too
([The Directorate's hull finish](asset-prompts-3d.md#the-directorates-hull-finish--spec-2248)).

*The Consortium's was accepted on 24 December 2026, on the named GPU's frames of the hulls and the
yards that wear it (#2296;
[issue-2296](screenshots/issue-2296/step-1/README.md#on-the-gtx-1070)).* It is plate the sea leans
on: dished between frames three metres
apart, each panel by its own depth and up to 7.5 cm, and struck here and there by a dent up to
7 cm deep. One image serves the navy's four finishes, `iron_grey`, `hull_black`, `oxide_rust` and
`hazard_amber`, on hulls and structures alike. The edge reaches up to 30 cm either side of a
crease over 25° on the grey, 25 on the black and 19 on the oxide, four fifths of the way to a
metal at 0.25, 0.13 and 0.12 of full light. The paint has none, since its chips are on the navy's
sheet. A part under 5 m long or 2.6 m across is a fitting. The finish under it is a contact's too
([The Consortium's hull finish](asset-prompts-3d.md#the-consortiums-hull-finish--spec-2296)).

The numbers that draw the Directorate's, the Knights' and the Consortium's are SPEC, accepted with
the hulls, and so are the Commune's pigment's. A row is a material's in its
navy's `SURFACE` (`tools/hull-models/factions/`), and `tools/hull-models/test/surface.test.mjs`
holds the two together. What the table leaves out of the three navies' rows, the drift, the mottle
and the grain, is TUNABLE. The Commune's relief was accepted before them, at the
heights its `SURFACE` gives.

| Material | What | Keys | Value |
| --- | --- | --- | --- |
| `shell_violet` | Ribs along the keel, a tile of 16 m | `ribs` | 4 |
| `shell_violet` | A rib's height and half-width, metres | `ribM`, `ribHalfM` | 0.085, 0.6 |
| `shell_violet` | The depth and half-width of the score between two, metres | `scoreM`, `scoreHalfM` | 0.035, 0.22 |
| `shell_violet` | Pits a rank, a tile | `pits` | 9 |
| `shell_violet` | A pit's depth and half-width, metres | `pitM`, `pitHalfM` | 0.03, 0.3 |
| `chitin_hull` | Height over the relief's mean where the ink starts to pale, and where it is palest, metres | `pigment fromM`, `toM` | 0.014, 0.063 |
| `chitin_hull` | The ink's multiple under the first, and at the second | `pigment ground`, `vein` | 0.92, 1.75 |
| `satin_alloy` | Widths of the plates by turns, metres | `widths` | 9, 6, 3 |
| `satin_alloy` | Sweep aft, metres a metre out | `rake` | 1 |
| `satin_alloy` | Rise of a plate, metres a metre, and the width of its lip, metres | `rise`, `lipM` | 0.022, 0.4 |
| `satin_alloy` | Half-width of its ground edge, metres, and its ink's multiple | `edge halfM`, `lift` | 0.18, 1.7 |
| `satin_crystal` | The same | `edge halfM`, `lift` | 0.14, 2.2 |
| `satin_alloy` and `satin_crystal` | Angle over which a crease takes the edge, degrees | `edge deg` | 25 |
| `iron_grey` | Frames along the keel and stringers across it, a tile of 24 m | `frames`, `stringers` | 8, 8 |
| `iron_grey` | The most a panel is dished, metres | `dishM` | 0.075 |
| `iron_grey` | Places along each side of a tile where a dent may fall, and the deepest, metres | `dents`, `dentM` | 6, 0.07 |
| `iron_grey` | Half-width of its worn edge, metres, and the light of the metal there | `edge halfM`, `bare` | 0.3, 0.25 |
| `hull_black` | The same | `edge halfM`, `bare` | 0.25, 0.13 |
| `oxide_rust` | The same | `edge halfM`, `bare` | 0.19, 0.12 |
| `iron_grey` and `hull_black` and `oxide_rust` | Angle over which a crease wears, degrees, and how far of the way to the metal | `edge deg`, `share` | 25, 0.8 |
| `iron_grey` and `hull_black` and `oxide_rust` | Least length and beam of a part that wears, metres | `edge leastM` | 5, 2.6 |

How far the client leans them is SPEC, promoted on 19 November 2026 with the owner's
acceptance, at the values the accepted frames were taken with.
`HIGH_GRAPHICS.HULL_SURFACE` in `packages/shared/src/constants.ts` holds each, and
`packages/frontend/test/highSpec.test.ts` holds this table to it. A number moves here
first, then there.

| What | Constant | Value |
| --- | --- | --- |
| Gain on the drawn slopes, 1 being the relief as its table gives it in metres | `HULL_SURFACE.RELIEF` | 2.5 |
| Spread of the indirect light from the deepest hollow to the highest crest, about the surface's own mean | `HULL_SURFACE.CAVITY` | 0.5 |
| Anisotropic taps a surface is read with, the trim sheets' four | `HULL_SURFACE.ANISOTROPY` | 4 |

Two things a tile cannot do, which the Blender hull does. It cannot find a hull's own
back, so the midrib follows the model's frame and a wide deck takes another every
16 m. And it cannot find a fin's outline, so what runs along a fin is laid out for it: a
leaf's veins are the trim sheet's (#2280).

Read on the named GPU's frames ([issue-1811](screenshots/issue-1811/README.md)), and
closed (#1811):

- **Blender is dropped for hero hulls** (D1). Beside the kit Corvette wearing this, the
  Blender one does not clearly win at the near cameras, and it adds 83,260 triangles a
  frame. The spike stays as [#1802](screenshots/issue-1802/README.md)'s
  record, and no shipped hull is built by it.
- **Nothing shimmers** on the swing round the hull (D2).
- **The lean stays 2.5.** It was set under the rig alone, before the world lit a hull
  (#1814), and the owner kept it under that light on 17 November 2026.
- **Three taps a clad fragment fit gate 6.** The frame reads 2.11 to 2.78 ms queued at its
  four cameras with them in it, inside the 8 ms
  ([issue-1801](screenshots/issue-1801/README.md#on-the-named-gpu)).

The tile's two faults, a fin's rays crossing a raked blade and the midrib's line along
each flank, were filed as
[#1844](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1844) (D3) and mended
there. The owner accepted its frames on 19 November 2026 and kept its three calls: a
blade's rays run parallel in its own frame, a face seen abeam reads a second image, and
the flank's laterals meet at the leaf's margin. #2280 takes the first away with the rays.

#### A searchlight on a standing prop

*Accepted on 17 December 2026, by the owner, on the named GPU's frames of a Cruiser's
beam across the vent stand
([#1926](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1926);
[issue-2175](screenshots/issue-2175/README.md); the build's
[frames and GPU readings](screenshots/issue-1926/README.md)). It adds no number of its
own: the stand takes the beam the way the ground does.*

In the [target frame](screenshots/issue-1799/README.md) a pool picks out the sides of
things standing on the rock. An own hull sweeping its beam over kelp or a vent stack
should give that same sense of height: the face toward the lamp lifts out of the water,
and the face away from it stays dark. The colour and strength belong to the hull that
threw the beam. A hull on Silent Running adds no light to the stand (limit 5).

**Reflected light, not another glint.** The stand receives the same directional irradiance
as the ground, at its own diffuse colour and face normal. It keeps its darker seafloor
register; it does not take a vessel's bright specular highlight, which could read as a
lamp at Survey. Leaving the stand lit by the rig alone was the other reading: the
ground and smoke could brighten on both sides of stone that never caught the light.
The beam follows a swaying blade. Terrain and own models shade it just as they shade the
ground. Licensed emissive parts, including the chimney mouth,
keep their own light and receive none of this term. Surfaces outside the cone receive
nothing from it. Contacts and the HUD stay as they were.

**The shadow belongs to the same stand** (#1927, accepted on 21 December 2026). Its opaque parts
enter the same [map a beam](#a-hulls-shadow-on-a-hull) as an own hull, in their drawn
pose: the kelp bends in the current and a chimney's solid lip stands above the rock.
Behind the stand the pool and the shaft lose the same share of the beam. The lit face
keeps its own light: two chimneys of one kind can shadow each other, not themselves.
The vent's amber light does not go out. Smoke, decorative swimmers and tactical marks
cast nothing. There is no new camera or pass and no change to detection.

#### An own hull's searchlight

*Accepted. The owner accepted this step's look in session on 19 November 2026, on the
named GPU's frames
([#1836](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1836);
[issue-1836](screenshots/issue-1836/README.md#on-the-named-gpu)), and its numbers are
SPEC, below. Three calls were taken in the open with the first frames: its strength, its
shadow, and how many beams a hull throws. **The owner kept all three** the same day: the
lamp halo's gain, the read shadow, and one beam a hull. The readings not taken stay
written under each. High at rest reads 2.05 to 2.72 ms queued on those frames, inside
gate 6's 8 ms. **Gate 7 reads in the standard palette:** the owner read the Corvette's
ring over its own pool on those frames the same day. The other three palettes were drawn
at the searchlight look's promotion on 20 and 21 December 2026, a Cruiser's ring over its
own pool in each, and the owner read it in all three on 21 December 2026
([issue-2175](screenshots/issue-2175/README.md#the-searchlight-looks-promotion-run)).*

Each of the player's own hulls throws one beam from its bow, along its heading, in its
navy's glow ([style-neon-noir.md](style-neon-noir.md) "World light"). A class's other
lamps are written and not thrown ([A beam from each lamp](#a-beam-from-each-lamp)), and
this section is the bow lamp's. Where the beam starts moved on 17 December 2026, by the
owner's call: at a lamp the model draws, and no longer at a point off the bow
([A beam starts at a drawn lamp](#a-beam-starts-at-a-drawn-lamp)).
It is agent light, the first at High: it pools on the ground and the stone, lights the
cladding of another own hull it crosses, and scatters in the water as a cone. It is the
first light with a direction, so it is the first to cast a shadow.

- **Its strength is the lamp halo's.** Limit 5 says a beam reads no louder than the
  hull's lamps, and gate 3 at High lets a lamp's light spread "only as far as its SIG
  says, as the halo does". So a beam takes the halo's own gain
  ([Lamp halo — SPEC](#lamp-halo--spec)): nothing through SIG 15, climbing to 1 at
  SIG 35 along gate 3's curve, and on to SIG 45, where it stops. The halo climbs to 80,
  and a beam does not follow it there because a pool is ground a mark stands on
  (limit 6). The server holds a hull on Silent Running to SIG 3 to 8, so it throws no
  beam and no pool, by construction. Two other readings were written. **The lamp's own
  factor**, which is its live SIG against its resting SIG, lights every hull at rest and
  leaves a silent hull a twentieth of a beam: a Light Scout resting at SIG 6 would
  floodlight the seabed. **The 61+ band alone**, where the prompt table says
  "floodlit", keeps the target frame's brightest light off almost every frame.
- **It looks at the ground a throw ahead.** A move order takes a hull down to the floor
  it is sent over, and a hull at rest in the crater hangs 66 drawn metres over it. A
  beam at one angle under the level put the first one's pool under its own keel. So a
  beam looks at the ground 130 m ahead of its lamp, between 8 and 50 degrees under the
  level: a hull skimming the floor rakes it, and one over the bowl does not look
  straight down. A beam starts at least 4 m over the ground, since a hull is drawn
  larger than life at the far dollies and its keel line with it.
- **Own hulls only in the accepted step.** A contact throws no beam and shadows none
  (limit 2). An own structure's work light is a later step, accepted on 17 December 2026
  ([A structure lights its approach](#a-structure-lights-its-approach)).
- **The ground's shadow is read, not rendered.** The ground is a height field, so a lit
  point asks the ground's own heights whether the line to the lamp clears them. Rock is
  ground here, so rock shadows ground, hull and water. Its edge is 2 m of clearance
  either way, soft and of one width. The twelve reads stood at the same places on
  every line, and a line from ground beside a corner's shadow crosses only a sliver
  of rock, which reads a step apart caught in runs of pixels: the edge drew teeth.
  Now each pixel of a surface starts its reads at its own place in the first step,
  and the pixels round any one spread their places across the whole step, so the
  share of them that catch a sliver is the sliver's share of a step, and the edge is
  grain. The reads stay between the first and last places they stood at: beside a
  steep face the heights are filtered up the wall, and a read nearer the point
  shadowed the face itself. The owner took the offset on 13 December 2026, on the
  named GPU's frames, over more reads and over keeping the teeth. It adds no read and
  no number, and the owner accepted it on 17 December 2026, on the named GPU's frames,
  the grain on a mesa's face beside a lamp with it
  ([#1888](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1888)). A point
  in the water keeps its reads. As accepted, a hull was read the same way, as its
  keel line and half its beam, and shadowed ground and water. The other reading was a
  shadow map a beam: a second camera and a pass a beam, which gate 8 refused a lighting
  change, for the silhouette of a hull where the read had its length and beam. On
  29 November 2026 the owner took the map for a hull's and a structure's shadow, on
  every reader, a step accepted on 13 December 2026
  ([A hull's shadow on a hull](#a-hulls-shadow-on-a-hull)). It retires the accepted
  capsule and its two numbers, and rock's shadow stays the read. The map now includes
  standing props (#1927); neither draws a roof over a passage.
- **The cone is cut by the same shadow.** A beam's light in the water is summed along
  each sight line through the cone, into the scatter pass's target, and a rock or a hull
  in the beam leaves a dark shaft behind it. As accepted no pass was added. Since #1928 a
  hull's shaft is read from its drawn shadow, a pass a beam, and keeps a quarter of the
  beam ([A hull's shadow on a hull](#a-hulls-shadow-on-a-hull)).
- **One beam a hull, and six a frame.** The target frame shows several lamps a hull,
  each with a beam. Three readings were written. **One beam, off the bow**, is taken:
  six beams light six hulls, and a beam costs every lit fragment in its cone the same
  whichever hull throws it. **A beam from each lamp the model carries** is the closest
  to the target, and a beam would leave a lamp the tactical pass draws. Six beams would
  then light fewer hulls. The owner kept one beam, and a beam from each lamp is a look
  step of its own ([#1845](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1845)).
  **A count a hull class**, written in
  [asset-prompts-3d.md](asset-prompts-3d.md), needs that doc's blocks first. That step
  was built on a count a class, sent back, and stands at one beam a hull again
  ([A beam from each lamp](#a-beam-from-each-lamp)). Past six,
  the hulls nearest the camera's focus throw theirs and the rest throw none: a beam off
  the frame lights nothing a player sees. The work lights keep the loudest instead
  (`workLight.ts`), which here would spend a beam on a loud hull across the map. As
  accepted, eight hulls might shadow; since #1928 every own model in a lamp's view does.
- **The ground reads it by its relief.** A beam has a direction, so the bake's slope
  shades it as it cannot shade the Lid's glow: a dune's lit face and its lee. The
  hollows take a share of it as they take a share of a pool.
- **A prop took none in the accepted step.** A decorative body takes a beam in
  [Life in the world's light](#life-in-the-worlds-light), and the side of a standing
  prop in [A searchlight on a standing prop](#a-searchlight-on-a-standing-prop).
- **No mark, lamp or halo is touched.** The lamp a beam leaves is the tactical pass's,
  at the strength its SIG set (gate 3). A mark over a pool stands bare (limit 6), and
  gate 7's glance at one reads in all four palettes (above).

`packages/frontend/test/searchlights.test.ts` holds the gain to the halo's, the silent
hull dark, the aim and the ground's shadow, and
`packages/frontend/test/rendererMarkers.test.ts` counts the beams a frame draws. Limit 2
is held by what the view hands over: its own units, which the wire types as the
player's (`OwnUnit`), and never a track.

How strong a beam is, where it looks and how its shadow is read are SPEC, promoted on
19 November 2026 with the owner's acceptance, at the values the accepted frames were
taken with. `HIGH_GRAPHICS.SEARCHLIGHT` in `packages/shared/src/constants.ts` holds each,
and `packages/frontend/test/highSpec.test.ts` holds this table to it. A number moves here
first, then there. Light is in the renderer's linear units, where the shared rig's key
gives 1.8 face on.

| What | Constant | Value |
| --- | --- | --- |
| Beams a frame draws, nearest the camera's focus first | `SEARCHLIGHT.MAX` | 6 |
| Light a face square to the beam takes at the reference distance, at the halo's gain of 1 | `SEARCHLIGHT.POWER` | 40 |
| That reference distance along the beam, metres | `SEARCHLIGHT.REF_M` | 100 |
| Distance inside which the fall by the square is softened, so the lamp is finite, metres | `SEARCHLIGHT.CORE_M` | 45 |
| Distance at which the beam's window closes, metres | `SEARCHLIGHT.REACH_M` | 520 |
| Live SIG past which a beam no longer brightens | `SEARCHLIGHT.GAIN_SIG_CAP` | 45 |
| Half-angle the cone is whole inside, degrees | `SEARCHLIGHT.INNER_DEG` | 10 |
| Half-angle the cone is gone outside, degrees | `SEARCHLIGHT.OUTER_DEG` | 17 |
| How far ahead of its lamp a beam looks at the ground, metres | `SEARCHLIGHT.THROW_M` | 130 |
| The least and the most a beam looks under the level, degrees | `SEARCHLIGHT.DEPRESSION_DEG` | 8, 50 |
| The least a beam starts over the ground, metres | `SEARCHLIGHT.LAMP_CLEAR_M` | 4 |
| Share of a beam an own hull's cladding takes, the thrower's included, of what ground would | `SEARCHLIGHT.HULL` | 0.5 |
| Share of a beam's light a metre of water scatters to the eye | `SEARCHLIGHT.VOLUME` | 0.0001 |
| Steps a sight line takes through the cone | `SEARCHLIGHT.VOLUME_STEPS` | 16 |
| Reads of the ground's heights between a lit surface and the lamp | `SEARCHLIGHT.SHADOW.STEPS` | 12 |
| The same, from a point in the water | `SEARCHLIGHT.SHADOW.VOLUME_STEPS` | 4 |
| Height the shadow's line is carried over the ground, so level ground never shadows itself, metres | `SEARCHLIGHT.SHADOW.LIFT_M` | 1.5 |
| Half-width of a shadow's soft edge, in metres of clearance | `SEARCHLIGHT.SHADOW.SOFT_M` | 2 |

Two accepted numbers left this table on 17 December 2026: `SEARCHLIGHT.CLEAR_M`, 3 m off
the bow, and `SEARCHLIGHT.KEEL`, 0.25 of a beam under the keel line. They said where the
lamp hung. The owner retired both with the call that a beam starts at a drawn lamp
([#2177](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2177)), and no
constant holds either now.

#### A beam from each lamp

*Accepted at one beam a hull on 20 December 2026, by the owner, on the named GPU's frames
of [issue-2185](screenshots/issue-2185/README.md), with the rest of the searchlight look
([#2186](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2186);
[issue-2186](screenshots/issue-2186/README.md) has the count's own frames).
Its numbers are SPEC: the table at this section's foot and `HIGH_GRAPHICS.LAMPS`
(`packages/shared/src/constants.ts`) say the same, and
`packages/frontend/test/highSpec.test.ts` holds the two together. Three rows stay TUNABLE:
the mast lamp's two and a flood's share, lamps no hull throws, so no frame has shown them.
A flood's throw and pitch are a yard's, accepted with it on 17 December 2026
([A structure lights its approach](#a-structure-lights-its-approach)). As first built
([#1845](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1845);
[issue-1845](screenshots/issue-1845/README.md)) the owner took four calls before any frame. On 24 November 2026: a count a hull
class, written in [asset-prompts-3d.md](asset-prompts-3d.md) first, under the frame's
cap. In session on 28 November 2026: where the lamps look, how a class's count is set,
and how the frame's six are shared. Three more came with frames the same day: a mast
beam on the manta stays as built, the mast lamp stands on the hull's back, and a hull lit
by another's mast beam stays as the accepted step lights one. The readings not taken stay
written under each. **The owner sent the step back on 17 December 2026**, on where its
beams start: each began in open water beside its hull. Where a beam starts is now
[A beam starts at a drawn lamp](#a-beam-starts-at-a-drawn-lamp), and this section keeps
the count, where each lamp looks and how the frame's six are shared.*

**One beam a hull for now, thrown from the front of the hull.** The owner decided this in
session on 18 December 2026, on the frames of a Cruiser throwing four
([#2186](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2186);
[issue-2186](screenshots/issue-2186/README.md)), and for some hulls a mast beam instead.
Every class's count is one, and the beam is its bow lamp's: the accepted beam, in its
strength and its aim. The **mast** and **flood** lamps below are
written and not thrown, since the call is for now: their numbers, their list and the
rounds that share them stay, and a count past one throws them again.

- **A Harvester throws a work light.** Its one beam leaves a lamp hung at its bow and looks
  at the floor below it, not ahead ([A Harvester's work light](#a-harvesters-work-light)).
  It is the hull's first beam, so it takes a bow beam's place in the frame's six, ahead of
  a yard. The Knights' threw its mast lamp's beam ahead before, the one hull that did,
  and no hull throws a mast beam now.
- **A hull listed with no bow lamp throws none.** One is: the Knights' Light Scout. The
  owner kept it dark on 20 December 2026, and its model gains no lamp.

What follows is the step as it was built, with a beam from each lamp.

The target frame shows several lamps a hull, each with a beam
([issue-1799](screenshots/issue-1799/README.md)). The accepted step throws one, off the
bow. #1845 threw a beam from each lamp a class was given. The first is the bow
lamp's, the accepted beam, and its strength, its aim and its shadow do not move.

- **Three kinds of lamp, and each looks at a depth.** The **bow lamp** looks at the floor
  a throw ahead, as accepted. The **mast lamp** is the highest lamp the model draws and
  looks along the heading 10 degrees over the level. Over
  level ground it meets none and throws no pool:
  its cone runs its whole reach in open water, and it lights what swims over the hull's
  own depth when the hull heads that way. Under a wall or a rim it lights the rock that
  stands over the hull. A **flood** stands on each flank and looks abeam at the ground
  80 m out, between 15 and 60 degrees under the level:
  a pool to port and one to starboard. Each starts at a lamp the model draws
  ([A beam starts at a drawn lamp](#a-beam-starts-at-a-drawn-lamp)). So a hull's lamps read the floor ahead, the water
  above and the ground beside. The angles are in the world's drawn metres, where depth is
  drawn at 0.22 of plan: 10 degrees climbs from a hull at 300 m to the manta's 165 m in
  170 m of plan. Three readings were written. **Bow, mast and a flood pair** is taken.
  **All down**, a bow pair toed out 20 degrees a side and then the floods, is the
  closest to the target frame's hull, and nothing would ever look up. **A fan off the
  bow** keeps every lamp there, splayed in yaw: a loud hull would read as one wider
  headlight and not as a lit vessel.
- **A class's count is its glow band's.**
  [asset-prompts-3d.md](asset-prompts-3d.md#searchlights-a-hull-class-throws) writes it
  for every class, and it is one in every band since 18 December 2026. #1845 gave one lamp
  through an idle SIG of 15, two through 35 and four past it,
  and one for a carrier's craft. The second lamp is the mast's, and the third and fourth
  are the flood pair. So under #1845 a class built loud threw more beams. A refit that
  moves a hull's SIG moves no count. Two other readings were written. **The band, held to
  three**, gives a loud class the bow and the floods and no mast: one loud hull then
  takes half the frame's six, not two thirds. **A count authored a class**, from the
  lamps each UNIT block names, is the most specific, and nothing would derive a new
  hull's.
- **Each lamp burns at the lamp halo's gain** (limit 5), as the bow's does: nothing
  through SIG 15. The count is the class's, and the live SIG alone says how
  bright. A Cruiser on Silent Running throws no beam, whatever its count. `SHARE` is
  a lamp's light of what the bow's is, 1 for both kinds: the issue's own words, read a
  lamp. The reading not taken holds a hull's whole light to one beam's, a share of one
  over its count, and a class built loud would then throw four dim beams.
- **No hull was lit by a lamp of its own.** A hull's cladding takes half of a beam that
  crosses it, and #1861's lanterns already light a hull, so gate 3 has little room near
  the fleet. Through 17 December 2026 this held by where a lamp hung: off the bow, off a
  beam end, and over the hull's top by what the mast cone's lower edge needed, so every
  point of a hull stood outside every cone of its own. A lamp now stands on its hull, and
  the owner turned the rule round
  ([A hull stands in its own beam](#a-hull-stands-in-its-own-beam)).
- **Where the mast lamp stands was taken twice, and then retired.** The highest lamp the
  model draws is where the beam starts now, and on 15 models of the 38 that is under
  half way up from the model's middle
  ([A beam starts at a drawn lamp](#a-beam-starts-at-a-drawn-lamp)). What follows
  is the record of the two takes. The first frames measured its height
  as 0.9 of the hull's beam. A Commune Cruiser's beam is its fins' span, then 72 drawn metres
  at the Close camera, and its lamp hung 65 m over its keel line, in open water. The
  second frames stood it over the bow, off it as the bow lamp hangs, which the owner had
  not chosen. Three readings were then put to the owner, on those frames. **On the
  hull's back, over its top by what the cone needs** is taken: two stations a hull, and
  the owner's first words. **Over the bow** throws a two-lamp class's beams from one
  point, a fan in pitch. **The hull's top, looking 25 degrees up** needs no clearance,
  and reopens the manta.
- **A mast beam can light an own hull ahead of it.** A beam lights the cladding of
  another own hull it crosses, as the accepted step has it, and a mast beam runs near the
  level where a bow beam passed under. With the lamp over the bow, a staged Cruiser's lit
  the Light Scout 250 m ahead of it at its own depth. The owner was shown that pair in
  session on 28 November 2026 and kept the rule, on the record. The reading under
  gate 3, owed to #1637's run, falls away until a second beam is thrown. On the hull's back the lamp stood higher and that beam
  passed over the Scout. A hull ahead and over the lamp's level still stands in it. Two
  other readings were written: **cladding takes no mast beam**, and **a mast beam at half
  on cladding**, each a flag a beam in the cladding's program.
- **A mast beam reaches the manta.** A hull at rest that heads toward the manta's loop
  puts it in the beam, which a bow beam never did
  ([A manta shows its belly](#a-manta-shows-its-belly)). The owner named this on the
  issue. [issue-1845](screenshots/issue-1845/README.md#the-manta-in-a-mast-beam) has the
  frames: a loud Cruiser's mast beam whitens the belly from 234 m. The owner was shown
  them in session on 28 November 2026 and kept the lamp as built. The reading of a
  belly at 0.7 in a beam, owed to #1637's run, falls away until a second beam is thrown. Two other readings were written. **Half
  the mast lamp's light** halves the belly's gain and dims the Corvette's cone at rest.
  **A rise of 25 degrees** climbs past the manta's depth within 65 m of the lamp, and
  the cone reads as a column over the bow.
- **Six a frame, the bow beams first.** At one beam a hull this is six hulls a frame and
  then the yards, and the rounds after them stand empty. `SEARCHLIGHT.MAX` stays 6, and the six nearest
  loud hulls to the camera's focus still throw. Each takes its bow beam before any takes
  a second lamp. Among hulls, next come the mast lamps, nearest first. A working
  structure takes its one after the bows and before the masts
  ([A structure lights its approach](#a-structure-lights-its-approach)). Then the flood pairs, a pair whole
  or not at all, since a hull lit to one side alone would read as a turn. So six loud
  hulls draw exactly what the accepted step drew. Under #1845 a small fleet showed the
  target's count; at one beam a hull none does. Two other readings were written. **Whole hulls first** is the issue's own
  words: six beams light as few as two hulls, and a loud hull third from the focus
  throws none. **A cap of 12** makes every lit fragment in a cone, and 36,000 motes a
  beam, pay for it. What the rounds cost: at the cap's edge two equal hulls differ by a
  mast or a flood pair, the nearer taking it.
- **Every reader of a beam reads them all.** The ground, a hull's cladding, the cone, the
  snow, the crater's bodies and a chimney's smoke read the one set of uniforms, so a new
  lamp lights and is shadowed as the bow's is.
- **No lamp is drawn for a beam, and no model changes**, but for the Harvesters' work
  light ([A Harvester's work light](#a-harvesters-work-light)). A searchlight is a beam the
  world pass throws, from a lamp the model already draws. The lamps a model carries stay
  the tactical pass's at the strength gate 3 sets, and no mark is touched (limit 6). Under #1845 a loud
  class stood its ring over four pools and cones, and gate 7's glance was to be asked again.
  At one beam a hull the ring stands over one, as it did when the accepted step was read.

`packages/frontend/test/searchlights.test.ts` holds the count a class to
[asset-prompts-3d.md](asset-prompts-3d.md)'s table, the bow beam's aim unmoved, where
the mast and the floods look, every lamp dark on Silent Running, the rounds and this
table. `packages/frontend/test/hullLampSeats.test.mjs` holds all 62 models to the one beam
each throws, and `packages/frontend/test/rendererMarkers.test.ts` counts a loud Corvette's
one at High.

| What | Constant | Value |
| --- | --- | --- |
| A glow band's top idle SIG and the beams a class in it throws, a pair a band | `LAMPS.BANDS` | 15, 1, 35, 1, 100, 1 |
| Beams a carrier's craft throws | `LAMPS.CRAFT` | 1 |
| How near its lamp a hull's plate is the lamp's housing and shadows nothing, metres at the class's design length | `LAMPS.FITTING_M` | 2 |
| How far over the level the mast lamp looks, degrees (TUNABLE, not thrown) | `LAMPS.MAST.RISE_DEG` | 10 |
| Its light, of the bow lamp's at the same live SIG (TUNABLE, not thrown) | `LAMPS.MAST.SHARE` | 1 |
| How far abeam a flood, and a yard's light, looks at the ground, metres | `LAMPS.FLOOD.THROW_M` | 80 |
| The least and the most a flood, and a yard's light, looks under the level, degrees | `LAMPS.FLOOD.DEPRESSION_DEG` | 15, 60 |
| A flood's light, of the bow lamp's at the same live SIG (TUNABLE, not thrown) | `LAMPS.FLOOD.SHARE` | 1 |
| How far ahead of its lamp a Harvester's work light looks at the ground, metres | `LAMPS.WORK.THROW_M` | 12 |
| The least and the most it looks under the level, degrees | `LAMPS.WORK.DEPRESSION_DEG` | 8, 78 |
| Live SIG past which it no longer brightens | `LAMPS.WORK.GAIN_SIG_CAP` | 28 |

#### A beam starts at a drawn lamp

*High only. Accepted on 20 December 2026, by the owner, on the named GPU's frames of
[issue-2185](screenshots/issue-2185/README.md), with the rest of the searchlight look
([#2177](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2177)). It adds no
number. The owner sent [A beam from each lamp](#a-beam-from-each-lamp) back on 17 December 2026, on the
staged Commune Cruiser's frame ([issue-2175](screenshots/issue-2175/README.md)): each
cone began in open water beside the hull, at no lamp. Three answers were written on the
issue, and the owner took the first the same day. **Each searchlight starts at a lamp
the model already draws**, as a yard's work light starts at its fixture
([A structure lights its approach](#a-structure-lights-its-approach)). **A new fitting
on each class** is shape-work over every hull script, and **a lamp head drawn at the old
points** keeps a light in open water with a prop under it. Both were declined. A
software rasteriser's frames and the named GPU's of 20 December 2026 are in
[issue-2177](screenshots/issue-2177/README.md).*

On the 62 hull models the nearest lit part to a point a beam started at stood 3.6 m off,
on the Knights' Versicle, and most stood 10 to 30 m off. So this step moves every beam's start, the accepted bow
beam's with them, and moves nothing else of a beam: its strength, where it looks, its
cone, its shadow and its share of the frame's six are as they were.

- **Which lamp is written, a model at a time.**
  [asset-prompts-3d.md](asset-prompts-3d.md#the-lamp-each-beam-starts-at) names the lit
  part each beam of each model starts at, and the owner asked for that list first. The
  bow beam takes the foremost lamp the model draws, save four rows the list names, the
  mast beam the highest of the rest, and each flood one on its flank, where a hull throws
  them ([A beam from each lamp](#a-beam-from-each-lamp)); an engine's vent, a stack's throat and an
  antenna's tip are no lamp. The other reading was **the lit part nearest each old point**,
  which needs no list. Nothing lit stood near those points, so nearest cannot tell a
  lamp from an engine vent or a drive's glow, and a rebuilt model would move a beam with
  nothing on a page saying so.
- **A beam leaves the face of its lamp.** The view measures each named part once, on the
  template High draws from: the point where a line from outside the part, back through
  its middle, first meets it. That line runs from ahead for the bow lamp, from above for
  the mast lamp and from abeam for a flood. So a cone starts on the lamp's own glass and
  moves with the *drawn* model at every dolly, as a yard's does.
- **A lamp stands where its model draws it.** Foremost is not the stem, and highest is
  not the hull's back. On 28 of the 61 models with a bow lamp the beam leaves 10 m or
  more abaft the stem, and on 14 of the 38 with a mast lamp it leaves under half way
  from the model's middle to its top: the Directorate's and the Knights' hulls draw
  their light low. [lit-parts.md](screenshots/issue-2177/lit-parts.md) lists every lit
  part of every model beside its row, and counts both. The other reading holds the mast
  lamp to **at least half way from the model's middle to its top, or none**, and takes
  the mast beam from those 15. The call fell away on 18 December 2026 with the second
  beam, and no hull throws from any of the 15 now.
- **A beam with no lamp is not thrown.** A class's count is the most its hulls throw. At
  one beam a hull, one class is dark for it, the Knights' Light Scout.
  Of the lamps #1845 gave, four are not drawn, on three classes, all the Knights': the
  Light Scout's bow beam, the Abyssal Submersible's mast beam and the Clarion's two
  floods. The Harvester's bow beam was a fifth until its work light was drawn. Two other
  readings were written. **The nearest lit part** starts the Light
  Scout's bow beam at a navigation mark aft of amidships, and two beams of the Abyssal
  Submersible at its one seam. **A lamp added to those four models** is shape-work, and
  the owner declined a new fitting as the general answer. The owner took the rule as
  built on 20 December 2026: the Light Scout stays dark.
- **A flood pair is whole.** A model with a lamp on one flank alone throws neither
  flood, since a hull lit to one side would read as a turn. No row of the list is so.
- **A hull takes and shadows its own beams.** As first built it did neither, and a
  set-back bow lamp shone through its own bow
  ([A hull stands in its own beam](#a-hull-stands-in-its-own-beam)).
- **A beam still starts over the ground.** A start nearer the ground than
  `SEARCHLIGHT.LAMP_CLEAR_M` goes to the nearest place that is not, up or back along its hull
  ([#2453](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2453); SPEC: the owner accepted it as built on 29 December 2026,
  on [the GTX 1070's frames](screenshots/issue-2453/gpu/README.md#the-last-two-views)). Off
  a level floor that is a lift, as before. Of the hulls that stand by a cliff
  ([A hull beside a wall](#camera--projection)) nearly half have their bow in it, and a lift alone
  threw the beam from up the face: 91 m over the lamp in the middle case on the Ventfront Divide
  and 290 m at most. It starts 28 m off the lamp now, and 39 m at most
  ([issue-2453](screenshots/issue-2453/README.md#its-beam)). So as a bow comes out of a cliff its beam
  starts a little above it for 0.06 s, which was accepted with the rest.
- **Five numbers are retired, and none is added.** The accepted beam's
  `SEARCHLIGHT.CLEAR_M` and `SEARCHLIGHT.KEEL`, and `LAMPS.MAST.AHEAD`,
  `LAMPS.MAST.CLEAR_M` and `LAMPS.FLOOD.OUT_M`, each said where a lamp hung beside the
  model. The model says it now.
- **No model changes.** Only an own hull's template is
  measured, since no contact throws a beam. The Harvesters' models gained one lamp three days
  later ([A Harvester's work light](#a-harvesters-work-light)).

`HULL_LAMP_PARTS` and the measure are `packages/frontend/src/game/hullLampSeats.ts`.
`packages/frontend/test/hullLampSeats.test.mjs` holds the list to the prompt kit's table
and every name to a lit part of its committed model that is no exhaust. It holds each
bow lamp ahead of amidships, each flood on its own flank, and each mast lamp within a
metre of the highest its model draws. `packages/frontend/test/searchlights.test.ts` holds a beam to
its lamp, no beam without one and a flood pair whole.

#### A hull stands in its own beam

*High only. Accepted on 20 December 2026, by the owner, on the named GPU's frames, with
the rest of the searchlight look
([#2185](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2185);
[issue-2185](screenshots/issue-2185/README.md)). The owner picked this on Look Calls on
18 December 2026: a hull shadows its own beams, so a set-back bow lamp lights its own bow,
and less ground. Its one number, `LAMPS.FITTING_M`, is SPEC, and
[A beam from each lamp](#a-beam-from-each-lamp) prints it.*

- **A hull's plate takes its own beam.** It takes `SEARCHLIGHT.HULL` of it, half, as
  another hull's does. A lamp is softened inside 45 m and no nearer, so plate a metre
  from its lamp takes about 99 units to a pool's 17 to 21, where it faces the lamp. Gate 3
  reads a brighter hull as a louder one, and the light burns by the same live SIG as the
  lamp: nothing through SIG 15. The reading not taken, **a share of its own**, needs a
  number, and waits for a frame that asks for it.
- **A hull's plate shadows its own beam.** The casters' pass draws the thrower as it
  draws any model in the cone, so the ground, the water and the snow behind a bow keep a
  quarter of the beam (`CAST.SHARE`).
- **In its own beam a hull is told by distance.** A model knows itself by an id and
  shadows no plate of its own ([A hull's shadow on a hull](#a-hulls-shadow-on-a-hull)).
  In the beam it throws, that would light plate behind plate. There its cladding asks the
  map as the ground does, and `CAST.BIAS_M` keeps a lit face from its own shadow. In any
  other hull's beam the id still holds.
- **The lamp's housing casts nothing.** A seat is on the glass of its lamp, with the plate
  that carries it a hand away. Plate within `LAMPS.FITTING_M` of the lamp, at the scale
  the hull is drawn, is left out of the map. The lamp itself is no caster, since the map
  holds cladding alone. **It is 2 m, by the owner's call** of 20 December 2026, on the
  named GPU's frames of 2 m and 8 m: the deck cuts the beam wherever it stands in it. The
  two not taken: **8 m**, where only a long deck cuts a beam and most pools stay whole, and
  **no cut**, where a hull takes its beam and never shadows it.
- **What a beam loses is its model's.** [own-plate.md](screenshots/issue-2185/own-plate.md)
  measures all 61 models that throw a beam, at 28 degrees under the level, about where a
  hull on station looks, and the Harvesters' work lights at their 78. A lamp on the stem loses nothing. A lamp on a long foredeck is
  shut by that deck, and its pool on the floor falls to the quarter a shadow leaves.

`packages/frontend/test/searchlights.test.ts` holds the thrower's id and its housing to
each beam, and the cladding's program to this rule.
`packages/frontend/test/searchlightCast.test.ts` holds the casters' pass to it, and
`packages/frontend/test/rendererMarkers.test.ts` holds the view to drawing the thrower there.

#### A Harvester's work light

*Accepted on 20 December 2026, by the owner, on the named GPU's frames
([#2197](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2197);
[issue-2197](screenshots/issue-2197/README.md)), with the Consortium's lamp moved where it
shows from above. Its numbers are SPEC in `HIGH_GRAPHICS.LAMPS.WORK`, and
[A beam from each lamp](#a-beam-from-each-lamp) prints them. The owner accepted every
hull's beam but the Harvesters' that day, and picked this from four options drawn on the
named GPU.*

A Harvester works the floor under its bow, and its beam looked past that floor. At rest
the pool was dim and 130 m ahead; on three of the four models the hull's own plate cut it.
So its one beam is now a **work light**: a lamp hung at the bow, looking at the ground
the cutters work.

- **Each navy's Harvester draws the lamp.** It is one lit part, `work_lamp`, on a short
  mount at the bow, in its navy's own fittings
  ([asset-prompts-3d.md](asset-prompts-3d.md#the-lamp-each-beam-starts-at)). It is a small
  fitting and no new outline. On three navies it hangs under the bow and nothing of it
  shows from above, so the chart's maps and the gate-3 measure do not move.
- **The Consortium's shows from above.** The owner's call of 20 December 2026, with the
  look: "hang the Consortium's lamp where it shows from above". Under that hull's bow
  plate nothing of the lamp showed from straight above, and at the Home camera's pitch
  0.4 m² at most, from four bearings ahead. It hangs
  on a boom out of the bow plate's starboard flank, and an eye at the Home camera's pitch
  sees its lit face from each of 24 bearings round the hull. An eye 15 degrees lower loses
  it behind the hull from five bearings to port
  ([lamp-seen.mjs](screenshots/issue-2197/lamp-seen.mjs)). Its maps carry the boom and
  the lamp, and gate 3 counts the lamp with its running lights.
- **The lamp is on a contact's model too**, where it throws nothing, as no lamp of a
  contact's does.
  A hull's halo is one amount for its SIG, so its other lamps give the new one
  its share and glow a little less.
- **It looks nearly straight down.** It looks at the ground 12 m ahead of itself, and is
  held to 78 degrees under the level, so a hull on station lights the floor below its bow.
  The bow beam's throw and its limits stay every other hull's.
- **The beam leaves the underside of the lamp**, and the hull takes and shadows it by the
  rule every beam has ([A hull stands in its own beam](#a-hull-stands-in-its-own-beam)).
  The hull and its dredge gear stand clear of its cone, so they cut none of it.
- **It stops brightening at SIG 28.** The floor it lights is a third as far as a bow
  beam's, so the same lamp lights it several times as hard. At full strength the pool
  burned white and hid the ore. Below 28 it burns by the live SIG as every beam does, and
  nothing through 15. Past 28 a louder dredge is read on the hull's halo, its plume and
  its sparks, and not on this pool.
- **The dredge's own light stays.** A harvester that cuts also lights the ore beds round
  it (`workLight.ts`, #1555). That light is the work's: it is out when
  the hull only carries. This beam is the lamp's.

Three options were not picked. **A**, the beam as it was, shorter: its pool still stood
ahead of the work. **B**, the same beam with no shadow of the hull's own: it lit through
the plate. **C**, the new lamp looking ahead: the floor under the cutters stayed dark.

`packages/frontend/test/hullLampSeats.test.mjs` holds the lamp to the four Harvesters and
no other model, and its cone clear of its hull.
`packages/frontend/test/searchlights.test.ts` holds where the beam looks and where it
stops brightening.

#### A structure lights its approach

*High only. Accepted on 17 December 2026, by the owner, on the named GPU's frames of
the Commune Bastion's dock
([#1929](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1929);
[issue-2175](screenshots/issue-2175/README.md)). Its one number is SPEC: the table at this
section's foot and `HIGH_GRAPHICS.STRUCTURE_BEAM_SHARE` say the same, and
`packages/frontend/test/highSpec.test.ts` holds the two together. The
[target frame](screenshots/issue-1799/README.md) shows where a beam leaves a lamp and
where it meets the ground. On a standing structure that ground is the dock approach or
the working apron, not a circle of light under the entire building.*

- **A fixture, not every glowing part.** Use one existing light on the player's own
  commissioned model. A Bastion lights the approach from a dock mouth or its perimeter
  post, a Foundry from the lit end of its production bay, and a Slipway from its outer
  gantry. A Refinery uses an apron flood or a light on its feed gallery; a Vent Tap uses a
  wellhead flood. Each navy uses its own model's fitting. Running marks, warning
  beacons, reactor crowns and gun sights are not yard lights. A scaffold, a loading
  sprite and every contact throw nothing. Adding generic posts would move the
  approved model; treating every emissive surface as a projector would turn windows into lamps.
- **Look out and down.** The light leaves the outboard lip of the fitting and aims away
  from the building's centre, at the ground a hull flood's throw away, with that flood's
  pitch limits. The beam moves with the *drawn* model at every dolly. A fitting buried in
  relief throws nothing; no lamp is hoisted into open water to clear it. The building's
  cladding can stand between the lamp and its pool, as another own model can.
- **The navy's light, not a second instrument.** The beam has a quarter of the bow
  lamp's power at the same **live** SIG. It wears the active navy glow, stays
  dark through SIG 15, and stops brightening at 45. A fixed fire independent of SIG
  would light the ground even when the structure's own lamps went quiet (limit 5).
  Full bow power would put a hull's headlight right beside the ground. No fixture,
  halo, collar or HUD ink is redrawn.
- **Six beams between fleet and base.** Keep every hull's first claim as before: the
  nearest loud hulls' first beams, each its bow lamp's, a Harvester's work light among
  them. Then one working fixture per eligible structure nearest the focus
  (ties by id). Then any second lamp, the masts' and whole flood pairs, which no hull
  throws at a count of one. A yard gets no
  seventh beam. Serving all of a hull's lamps first would leave a nearby working dock
  dark behind two well-lit ships; reserving a slot for a dock would take away a bow.
  Pools, cones, snow and shadows use the existing beam and caster paths, not a second
  kind of spotlight.

Its throw and its pitch limits are a hull flood's (`HIGH_GRAPHICS.LAMPS.FLOOD`). They
stayed TUNABLE while [A beam from each lamp](#a-beam-from-each-lamp) was sent back, and
are SPEC since its acceptance on 20 December 2026, printed in that section's table.

| What | Constant | Value |
| --- | --- | --- |
| A fixture's share of a bow beam at the same live SIG | `STRUCTURE_BEAM_SHARE` | 0.25 |

#### A hull's shadow on a hull

*Accepted on 13 December 2026, by the owner, on the named GPU's frames of a hull and lit
ground in a Sentinel Turret's shadow ([#1928](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1928);
[issue-1928](screenshots/issue-1928/README.md),
[issue-1637/gpu](screenshots/issue-1637/gpu/README.md)). Its numbers are SPEC: the table
at this section's foot and `HIGH_GRAPHICS.CAST` (`packages/shared/src/constants.ts`) say
the same thing, and `packages/frontend/test/highSpec.test.ts` holds them together. The
owner took five calls in session on 29 November 2026, from options written
with the frames of a first build, which read a hull as its keel line and half its beam
([issue-1928](screenshots/issue-1928/README.md#the-first-build)). The readings not taken
stay written under each. Three more came the same day: the edge's width as built, gate
8's wording as written, and the crater's cap raised for the casters' passes.*

A beam lights the cladding of another own hull it crosses
([An own hull's searchlight](#an-own-hulls-searchlight)). Until this step only the ground
stood in its way there. A hull behind another, as the lamp sees them, stood fully lit, in
the dark shaft the nearer hull cut through the cone. A mast beam ran near the level,
where a bow beam passes under, so it found a second hull more often
([A beam from each lamp](#a-beam-from-each-lamp)). Now a hull or a structure in a beam
casts a shadow, and every surface the beam lights reads it.

- **The shadow is drawn, a map a beam.** Before the world pass, each beam's lamp looks
  down its own cone at the player's own models. It draws how far from the lamp the
  nearest stands, and which model that is, into one tile of a small target. A lit point
  asks its beam's tile whether something stands nearer the lamp than it does. So a hull
  shadows as its silhouette, fins and all. Two other readings were written. **One
  capsule, whatever reads it** was the first build: a hull as its keel line and half its
  beam, as the accepted step read one. A Commune Cruiser's half-beam was then 36 drawn metres
  and its body far narrower, so it shadowed water the hull does not fill. **A closer
  body for hulls alone** takes a hull's height where its fins make its beam the wider,
  and one hull then casts two shadows that disagree. A map needs a second camera, which
  gate 8 refused a lighting change. The owner released it for this map alone
  ([graphics-standards.md](graphics-standards.md#8-projection-discipline--one-camera-honest-geometry)).
- **Every reader reads the map.** The ground, a model's cladding, the cone, the snow, the
  crater's bodies and a chimney's smoke ask the one tile, so a shadow is one thing
  wherever it falls: the shaft a hull cuts in a cone ends on a dark hull, over dark
  ground. It takes the place of the capsule the accepted step read a hull by, and retires
  that step's `OCCLUDERS` and `HULL_EDGE`. Rock's shadow stays the read of the ground's
  heights. The other reading kept the map for cladding and the capsule for the ground and
  the water: the accepted step untouched, and a hull's shadow on the hull behind
  disagreeing with the one on the ground under it.
- **A shadow leaves a quarter of the beam.** `CAST.SHARE`, on every reader, for what the
  lit water round a shadow scatters into it. A shadowed face still keeps the rig, the
  Lid's glow and the pools under it
  ([A model in the world's light](#a-model-in-the-worlds-light)). Rock's shadow is whole,
  as accepted. Three other readings were written. **The whole beam** was the first
  build, and a hull behind another stood as dark as one outside the beam. **A quarter on
  cladding alone** leaves the ground and the water whole, and one shadow then has two
  depths. **A tenth** stands closer to the first build's frames.
- **A model knows itself by an id.** Each instance of an own model carries an id among
  the casters, and the map holds the nearest caster's id beside its distance. A point
  whose own model is the nearest the lamp is lit, whatever the distance says. So in
  another's beam no hull shadows itself, a face needs no bias against its own skin, and the faces a hull turns
  from a lamp are dark by where they look, as they were. What that costs is a hull's own
  parts: a fin throws no shadow on its own back. The other reading told a model by
  distance alone. A fin would then shadow its own back, and at a map's grain a lit face
  would speckle with its own shadow.
- **Structures cast too.** An own structure's cladding is drawn into the map as a hull's
  is, so a structure shadows the ground behind it, the water and any hull there. Two
  other readings were written. **Hulls alone cast** left a structure shadowed and
  shadowing nothing. **Hulls alone are shadowed** left a structure's cladding as the
  accepted step lit it. A contact casts nothing and is in no map (limit 2): its model is
  not the world pass's. A standing prop casts by the same rule (#1927). A body of the
  crater's life is shadowed and casts none.
- **A soft edge of one width in the map.** A surface asks five points of its tile, the
  one it stands at and four `CAST.SOFT_TEXELS` off it along both axes, and takes their
  mean. A point in the water and a mote of snow ask one. So an edge is wider the farther
  from the lamp it falls. The owner kept it. The other reading holds an edge to a width
  in metres, as the ground's shadow has: more taps near the lamp, where a metre is many
  texels. The accepted step's hull edge was a share of the hull's beam.
- **A hull is shadowed by its own lamp, since #2185.** As accepted, a lamp hung where its
  hull stood outside its cone, so none was. A lamp now stands on its hull, and the map
  holds that hull too, all but the lamp's housing
  ([A hull stands in its own beam](#a-hull-stands-in-its-own-beam)).
- **A lamp draws what stands in its cone.** Before a beam's pass the view leaves out
  every kind of model with none in that beam's cone, by a sphere about each model. The
  thrower is in its own. A kind is drawn whole or not at all. The other reading drew every
  own model in the lamp's square view: the same pixels for more
  triangles, which the crater's frame has a cap on
  ([free-water-slice.md](free-water-slice.md) §7). The owner raised that cap from
  900,000 to 950,000 on 29 November 2026, on a staged Bastion in two beams.

What it costs: a pass a beam, six at most, each into a tile `CAST.SIZE` square of one
target, 1,536 × 1,024 in two half-floats a pixel with a depth buffer. A pass draws the
cladding of each kind of own model with one in its lamp's cone, one call per material
per kind. Standing props draw one call per solid part per slug, with only the instances
in reach.
[graphics-standards.md](graphics-standards.md) gate 6 allocates it, and
[issue-1928](screenshots/issue-1928/README.md) reads it against the 8 ms.

`packages/frontend/test/searchlightCast.test.ts` holds where a lamp's view looks and what
it covers, a point's tile, the rule a tap is read by, what the pass draws and this table.
`packages/frontend/test/hullLight.test.ts` holds that each own model's cladding carries its
id, and that a contact's template carries none.

| What | Constant | Value |
| --- | --- | --- |
| A tile's side, pixels | `CAST.SIZE` | 512 |
| Share of a beam a hull's or a structure's shadow leaves | `CAST.SHARE` | 0.25 |
| How much nearer the lamp a caster must stand to shadow a point, metres | `CAST.BIAS_M` | 0.75 |
| How far along each axis of the tile a surface's four other taps stand from its own, texels | `CAST.SOFT_TEXELS` | 1.5 |
| The nearest a caster is drawn to its lamp, metres | `CAST.NEAR_M` | 0.5 |
| How far the map's view opens past the cone's outer angle, degrees | `CAST.MARGIN_DEG` | 1 |

#### Life in the world's light

*Accepted on 17 December 2026, by the owner, on the named GPU's frames of the crater's
life at Home, Close and the garden
([#1837](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1837);
[issue-2175](screenshots/issue-2175/README.md); the build's
[issue-1837](screenshots/issue-1837/README.md)). Its numbers are SPEC: the table at this
section's foot and `HIGH_GRAPHICS.LIFE` say the same, and
`packages/frontend/test/highSpec.test.ts` holds the two together. A deep fish's seat
light (`LIFE.GLOW.SEAT`, #1857), a step of its own, is SPEC too since the owner accepted
it on 21 December 2026. Where each body stands (`FREE_WATER_HIGH_LIFE`) stays TUNABLE, as the
manta's loop has, since [free-water-slice.md](free-water-slice.md) §5 writes bands and
not slots. The owner took three calls in session on 20 November 2026,
before any frame: the bodies are the crater's decorative life, the drifting bodies are a
new jelly model, and the vents are an authored stand on the rim. The schools were the
step's first instalment and the jelly its third. Its own light is the section after this,
on a fourth call of the owner's, and the vents the one after that. Three more calls were
taken in the open with the frames, and the acceptance took them: a body's register, a
fry's own light, and where High's life stands.*

The crater's decorative bodies
([free-water-slice.md](free-water-slice.md) §5) were props in the world pass under the
shared rig: a fish beside a lit hull stood in none of the light the hull did, and read as
a hole in the water. Each now draws from a template of its own, as an own hull does.

- **A body takes the light a hull takes.** The rig stays, and beside it a face takes the
  Lid's glow by how far it looks up and by the water over it, and the pools from below.
  Its three shares are knobs of its own, set to a hull's
  ([A model in the world's light](#a-model-in-the-worlds-light)), since a fish beside a
  hull stands in the same light. An own hull's searchlight lights a body
  that swims through it, at half of what ground would take, and the ground and a hull
  shadow it. So a school crossing a beam shows in the navy's glow, and one outside it is
  lit by the Lid alone.
- **It answers the light and never the hull** (limit 4). Where a body swims is its
  authored loop and the shared match time. A beam finds a school or misses it and moves
  neither. A contact throws no beam, so no body is ever lit by one (limit 2).
- **Its register is the cladding's ceiling.** A prop's brightest material is held to
  0.06 linear, under every vessel, and at that a body a few pixels long is darker than
  the water behind it. Three readings were written. **The props' 0.06** keeps the rule
  and loses the fish. **An own hull's cladding ceiling, 0.16**, is taken: a body stands
  no brighter than a vessel's cladding, so scenery still never out-reads one, but for
  the manta's belly ([A manta shows its belly](#a-manta-shows-its-belly)). **A silver
  flank**, 0.4 and up, reads best under the Lid and blooms white in a beam.
- **A schooling fry carries one light of its own**, in `life-glint`
  ([style-neon-noir.md](style-neon-noir.md) "World light"). Under the Lid alone a school
  at the cladding's register is still only a little paler than the water, and the law
  gives the world layer "the modelled bodies of public life with their light". Three
  readings were written. **No light but the deep fish's photophores**
  leaves a school dim wherever no beam is. **One point on each schooling fry** is taken:
  a soft disc 0.22 m across on the flank, drawn in the world pass, so the water takes it
  with distance and the bloom spreads it a little. One light stands under the lamps of a
  hull loud enough to throw a beam: on the software frames it peaks at 144 of 255, and the
  Corvette's lamp, at SIG 28, at 165. Light adds, so where a dense school's lights overlap
  the peak is 160, level with the Harvester's lamp at SIG 18. A quiet hull's lamp is
  dimmer than one fry: the Light Scout's, at SIG 6, reads 130. World light is not loudness
  ([What it releases at High](#what-it-releases-at-high)). A fry over a quiet
  hull's lamp is kept as built: the owner read a school beside a hull as clear of gate
  3's reading of it on 24 November 2026, on the named GPU's Close frame (#1863).
  **A light on every
  body** would make the ray and the outer fish lamps of their own. A light far enough to
  draw under 1.6 pixels is drawn at 1.6 with its level cut by the area gained, so a far
  school fades instead of sparkling.
- **A drifting jelly is not a lit body.** Its first cut was one: `env-drift-jelly` at
  the cladding's register, a pewter bell over dark arms, with a point of `life-glint` on
  each of the six seats its file marks, at a fry's level. A seat 190 m off read 127 of
  255 at Close, under every lamp, and the bell read by its body. The owner saw that
  frame on 20 November 2026 and asked for the target's jelly instead:
  [A jelly is a lantern](#a-jelly-is-a-lantern), below. Its seats are never the stipple
  channel's dots.
- **A fry's light is not the stipple.** Rung 5's stipple is public life's field mark, in
  the palette's fauna colour, on the tactical layer
  ([map-visuals.md](map-visuals.md) §8). This is world light, in a world token, and it
  never scatters, gathers or brightens for anything a match does. The deep fish's
  photophores were the stipple channel's: the next call moved them.
- **A deep fish's photophores are world light**
  ([#1857](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1857);
  [issue-1857](screenshots/issue-1857/README.md)). *Accepted on 21 December 2026, as
  built, on the named GPU's frames of [#2202](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2202).*
  Each of the six seats its file marks carries a point of `life-glint` in the
  fry's cloud, and no dot of the stipple channel stands on one: a seat drawn twice would
  be taken by the water once and handed back by the canvas. Three readings of the token
  were written. **`life-glint`** is taken, one token for the crater's fish. **A token of
  its own**, a palette's as `jelly-lantern` is, would be a third hue of life for six
  points a fish. **Leave them the stipple's** keeps a field mark's colour on a body the
  world pass lights. The owner took a seat's light in two calls in session on
  21 November 2026, on the software frames. It was read from two eyes: an orbit focused
  on a ring of fish at its least dolly, 250 m, where a 2 m fish draws 12 px at
  1920 × 1080, and NAV's flight, about 60 m from one. The dolly bounds an eye's
  distance to its focus and not to a fish, so an orbit focused past a ring can stand
  between the two, and no frame was taken there. Five readings were written. **A fry's point**, 0.22 m at a
  fry's 0.3, is under the 1.6 px floor at 250 m: a fish peaked at 71 to 111 of 255, a
  faint dash. **0.5 m at 0.4** peaked at 150 to 195 there, over the Corvette's lamp at
  165. **0.4 m at a fry's level** was the first call, at 108 to 161, and its flight
  frame overturned it: a flank's three seats stand 0.22 to 0.24 m apart, so discs that
  wide merge into one lit patch, lit skin and no photophore. **A fry's width at twice
  its level, 0.6** is taken: three points that stand apart on the flank, and a fish
  peaked at 102 to 162 from 250 m, until #1876 below. Its cost is the register. A
  seat's centre is over a fry's and over the bloom's threshold, and from a flight eye
  about 60 m off a fish
  peaks at 184, over that lamp, as the patch did at 186. A deep fish swims at 2,000 m
  and the fixture's hulls start at 300 m, so none stands beside a lamp unless a hull is
  ordered down, and whether its points muddy gate 3's reading of a hull there is the
  owner's glance. **Three points
  held under the lamp**, at a level of about 0.45, was put to the owner with these and
  not taken. The water takes a seat's light with distance, as it takes a fry's. So from
  gate 6's low camera the three rings the stipple drew into the pocket, 2 km off, are gone,
  and were under every reading captured there: the widest lifted a ring's pixels
  by 8 of 255. That is the cost of the move, and the owner took it with the
  first call. A seat's light is lit by the way its seat faces
  ([#1876](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1876);
  [issue-1876](screenshots/issue-1876/README.md)). The lift that keeps a body's flank
  from cutting a light's disc, a fry's 0.15 m, carried the far flank's aft light 1.3 cm
  through a body 0.12 m wide there, from abeam, where it added to the near one. Three
  readings were written, and the owner took two calls in session on 21 November 2026.
  **A lift of a seat's own, 0.04 m** was the first, and its flight frame overturned it:
  it hid a far flank's light from every bearing, and seen off square the flank cut the
  near discs into ovals. **Lit by its facing** is taken: a
  seat's light is whole while its seat faces the eye, within 60 degrees of square, and
  gone edge on, on its facet's own normal in the file. A far flank's light is then dark
  from every bearing, and the lift is a fry's again. Its cost is a fish seen end on,
  where both flanks' seats stand near edge on to the eye. From 250 m the ring's six
  peak at 64 to 113 where they peaked at 102 to 162: the two seen end on lost 42 and
  49, and the other four lost 5 to 29, which was a far flank's light showing. **A
  fry's lift and no more** leaves one point of three doubled from abeam.
- **The lit crater stands more life**, where the target's cameras read a body
  ([free-water-slice.md](free-water-slice.md) §5, "High's own life"): two streams of schools by
  the fleet's start, 480 fry and 48 outer
  fish, and five jellies over it, after the slots that stood before them and never among them, so
  none of those moved. #1856 adds a
  third stream, below. A school there
  keeps a tight station: a ribbon of fry 14 m long with a body about every metre. The
  first cut spread a school over 52 m, so that a still camera always held fish, and from
  the Close eye it read as scattered points and not as a school. Five schools a loop keep
  the frame filled instead.
- **A school stands before a light, to read dark against it**
  ([#1856](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1856);
  [issue-1856](screenshots/issue-1856/README.md)). *The owner accepted its look on
  24 November 2026, on the named GPU's Close frame
  ([issue-1891](screenshots/issue-1891/README.md#on-the-named-gpu)). Its slot stays
  TUNABLE with the rest of `FREE_WATER_HIGH_LIFE`, though step 3 is accepted.*
  The target's schools are dark masses against lit water. No model, material or light
  is new to get one. A source's volume stops at what the world pass draws, a body as
  the ground ([What is built at High](#what-is-built-at-high)), so a body before a
  source hides the light behind it. An outer fish carries no light. Its flank is still
  lit: by the rig, by the Lid's glow and by a quarter of a pool, less by its height
  over the floor, as a hull's is
  ([A model in the world's light](#a-model-in-the-worlds-light)). On the software
  frames a body before the vent stand reads at 0.65 of the water behind it, darker than
  the glow and paler than the target's near black. A silhouette is the aim, and the
  owner read it as one on the named GPU. Three readings were written. **A
  third stream, of outer fish, before the vent stand** is taken: a mill of 120 between
  the Close eye and the stand's light ([free-water-slice.md](free-water-slice.md) §5).
  **Move the rim's outer stream there** would change frames #1837 already shows. **Dim
  a fry's light where it is backlit** is refused: a light that answers a light is an
  instrument (limit 4).
- **No mark, lamp or halo is touched.** A fry's light is a point of the world layer's,
  under every mark, and gate 7's glance at a ring among a school is the owner's, on the
  named GPU.

`packages/frontend/test/lifeLight.test.ts` holds a body's template apart from the plain one, the
patch's anchors and the light's pass, and `packages/frontend/test/freeWaterDecoration.test.ts`
holds where each body stands.

| What | Constant | Value |
| --- | --- | --- |
| Share of the Lid's glow a face looking straight up takes, of what level ground takes at its depth | `LIFE.LID` | 1 |
| Share of a pool's light a face looking straight down takes on a body at the ground, of what that ground takes | `LIFE.POOL` | 0.3 |
| Height over the ground at which that share has halved, drawn metres | `LIFE.POOL_REACH_M` | 80 |
| Share of a beam a body takes, of what ground would | `LIFE.BEAM` | 0.5 |
| Linear luminance a body's brightest material is lifted to | `LIFE.ALBEDO` | 0.16 |
| A fry's light at its centre, in the renderer's linear units | `LIFE.GLOW.LEVEL` | 0.3 |
| Width of a fry's light, metres | `LIFE.GLOW.SIZE_M` | 0.22 |
| The least a light is drawn, pixels | `LIFE.GLOW.MIN_PX` | 1.6 |
| How far toward the eye a light is drawn from its body's axis, metres | `LIFE.GLOW.LIFT_M` | 0.15 |
| A deep fish's seat light at its centre, in the renderer's linear units (#1857) | `LIFE.GLOW.SEAT.LEVEL` | 0.6 |
| Width of a deep fish's seat light, metres (#1857) | `LIFE.GLOW.SEAT.SIZE_M` | 0.22 |
| Cosines between a seat's facing and the sight line at which its light is dark, and whole (#1857) | `LIFE.GLOW.SEAT.FACE` | 0, 0.5 |
| A jelly's seat light at its centre, in the renderer's linear units | `LIFE.GLOW.LANTERN.LEVEL` | 0.3 |
| Width of a jelly's seat light, metres | `LIFE.GLOW.LANTERN.SIZE_M` | 0.55 |

#### A jelly is a lantern

*Accepted on 13 December 2026, by the owner, on the named GPU's frames of the lanterns
over the fry ([#1939](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1939), #1837; [issue-1837](screenshots/issue-1837/README.md)). Its
numbers are SPEC: the table at this section's foot and `HIGH_GRAPHICS.LIFE.JELLY`
(`packages/shared/src/constants.ts`) say the same thing, and
`packages/frontend/test/highSpec.test.ts` holds them together. `JELLY.FAR` is the far
bloom's, below, and `JELLY.SPILL` is
[A lantern lights what passes it](#a-lantern-lights-what-passes-it)'s, SPEC since
17 December 2026. The owner called it in session on 20 November 2026, with a crop of the target
([target-jelly.jpg](screenshots/issue-1837/target-jelly.jpg)): bring the jellies closer to
the target's and develop their bioluminescence, in as many rounds as it takes. Four
calls were taken in the open on the way, and the owner kept them with the frame: its
hue, how bright it stands, what moves, and its strands beside the Tetherjelly's figure. The round's critic
overturned the first hue, which is now a palette's own.*

The target's jelly is light and not a lit body: a translucent bell glowing from within,
over long strands of beads of light. At High `env-drift-jelly` is drawn as one.

- **The bell is a membrane.** Each face adds its light to what is behind it and hides
  nothing, both sides drawn. So the far wall shows through the near one, and the edge,
  where the eye looks along the skin, is the brightest of it: what a thin lit skin does.
  Sixteen radial canals and the lip are brighter lines on it, and the short lobes under
  the bell a plainer light. The file emits nothing and is flat-shaded stone at intake;
  the renderer gives the membrane one normal a vertex, so the skin curves where the
  file's facets meet.
- **Its strands are beads of light, not geometry.** Eighteen hang from the lip, 7 to
  12 m long and 18 beads each, smaller and dimmer toward the tip. The first cut hung
  twenty-two of up to 17 m, a curtain 2.4 bell-widths long where the target's strands
  fall about 1.4. With them go a point on
  each of the six seats the file marks, and one soft disc 15 m across for the glow in
  the water round the bell. All are points of the world pass, as a fry's light is, each
  never narrower than its floor.
- **Its light is a token of its own, `jelly-lantern`, and a palette's**
  ([style-neon-noir.md](style-neon-noir.md#world-light--the-terrain-carve-outs)). Four
  readings were written. **The target's own hue** is Hadron's glow within a degree, and
  violet is reserved: no world-owned light takes an agent's token. **`life-glint`**, the
  bone white the first cut wore, keeps one token for all life and is nothing like the
  target. **One orchid pink for every palette** was taken first, and the round's critic
  overturned it on a measurement: to a tritanope it stood 1.7 dE from the Directorate's
  glow. That projection of a tritanope had no red-green axis
  ([#1905](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1905)); a
  deuteranope's 4.2 dE from a Tier 2 contact refuses the one pink all the same.
  **A lantern each palette owns** is taken, as a navy's inks are: an orchid pink
  in the standard palette, 35 degrees pinker than Hadron's violet and 29 bluer than the
  interface's magenta, a saturated violet in the red-green pair's and that orchid a shade
  pinker in tritanopia's (#1913). Its floor is
  25 dE from every navy's inks, every contact tier, both chrome neons and
  `neon-violet`, to the eye its palette serves. All four hold it, and what the floor
  leaves out is in
  [style-neon-noir.md](style-neon-noir.md#world-light--the-terrain-carve-outs). A lantern
  follows a palette changed mid-match.
- **It moves, and for nothing** (limit 4). Three things run on the shared match time,
  each jelly's clock 19.75 s ahead of the last's. That leaves every pair of the five at
  least 1 s apart in the stroke, 1.75 s in the wave and 1.25 s in the sway, so no two
  are in step. The first stagger, 2.3 s, folded two of the five onto one another, 0.2 s
  apart in the wave. The bell strokes: once in
  5.5 s the lip is drawn in by 16% of its radius and let go. The strands sway 1.8 m at
  the tip and trail 5 m behind the way the jelly drifts. And a wave of light runs from
  the crown down the bell and out along the strands once in 9 s, at 5 m/s, adding 60% to
  what it passes. High lets a world light move smoothly
  ([What the world layer may do at High](#what-the-world-layer-may-do-at-high)). No
  hull, shot, ping or camera starts, hurries or brightens any of it, and reduced motion
  holds all three, with no wave held on the body.
- **It stands at about the target's own level.** The target's jelly reads 176 of 255 at
  its brightest. On the Close frame the three nearest lanterns' lips read 189, 177 and
  164, from 190, 260 and 318 m, the far two 146 and 142, and a bead 149 at most. The
  first take stood them at 218 and was turned down. A lantern is still the brightest life in
  the frame, and over every lamp beside it, which read 165, 159 and 130. The first cut
  held a seat under the lamps; that was the author's bar and not a rule. World light is
  not loudness at High, and what tells a lantern from a lamp is its hue and its form.
  The held frames show no wave, which adds 60% as it passes. A lantern at 189 of 255 over
  every lamp beside it is kept as built: the owner read five lanterns over the fleet as
  clear of gate 3's reading of a hull on 24 November 2026, on the named GPU (#1863).
- **It is not the Tetherjelly's figure.** A shallow bell over trailing strands is also
  what a Tetherjelly field's stipple draws ([map-visuals.md](map-visuals.md) §8), and
  [free-water-slice.md](free-water-slice.md) §5 keeps the two apart. Three readings were
  written. **A bell alone** is clear of the figure and is not the target. **Strands as
  unbroken lines** leave the figure's dots, and the target's beads with them. **Beads, as
  the target has them** is taken, on the owner's call for the target. What still stands
  between the two: a lantern is a lit skin and not a figure in dots, in its own hue and
  not the fauna colour, a seventh as wide, over eighteen strands and not six, alone and
  adrift where a field's bells stand. The owner kept the figure as built on 24 November
  2026 (#1863).
- **No mark, lamp or halo is touched.** A lantern hangs
  inside the Harvester's ring at Home and the Corvette's at Close, and along every
  ring's circle the lanterns lift the ground by 10 of 255 at most.

`packages/frontend/test/jellyLight.test.ts` holds the two templates apart, the membrane's
blend and pass, the patch's anchors, the points a jelly hangs and what reduced motion
holds, and `packages/frontend/test/tutorialLoading.test.mjs` counts them in the crater.

| What | Constant | Value |
| --- | --- | --- |
| Light a face of the bell square to the eye gives, in the renderer's linear units | `LIFE.JELLY.BELL.LEVEL` | 0.04 |
| What a face edge-on adds | `LIFE.JELLY.BELL.RIM` | 0.2 |
| How fast that falls toward the face: the exponent on one less the cosine | `LIFE.JELLY.BELL.RIM_POWER` | 2.2 |
| Radial canals round the bell | `LIFE.JELLY.BELL.RIBS` | 16 |
| What a canal adds on its line | `LIFE.JELLY.BELL.RIB` | 0.04 |
| How thin that line is: the exponent on its cosine | `LIFE.JELLY.BELL.RIB_POWER` | 12 |
| What the lip's band adds | `LIFE.JELLY.BELL.MARGIN` | 0.07 |
| Half-width of that band, metres | `LIFE.JELLY.BELL.LIP_M` | 0.3 |
| Light of the lobes under the bell | `LIFE.JELLY.BELL.CORE` | 0.08 |
| Strands a jelly hangs | `LIFE.JELLY.STRANDS.COUNT` | 18 |
| Beads a strand | `LIFE.JELLY.STRANDS.BEADS` | 18 |
| The longest strand, metres | `LIFE.JELLY.STRANDS.LENGTH_M` | 12 |
| The shortest, as a share of the longest | `LIFE.JELLY.STRANDS.SHORTEST` | 0.6 |
| Where a strand hangs, as a share of the lip's radius | `LIFE.JELLY.STRANDS.ROOT` | 0.94 |
| How much of that radius a strand is gathered in by, at its tip | `LIFE.JELLY.STRANDS.GATHER` | 0.3 |
| Width of a bead at the lip, metres | `LIFE.JELLY.STRANDS.SIZE_M` | 0.45 |
| How much narrower the bead at the tip is, as a share | `LIFE.JELLY.STRANDS.TAPER` | 0.45 |
| A bead's light at its centre, at the lip | `LIFE.JELLY.STRANDS.LEVEL` | 0.38 |
| How a bead's light falls to the tip: the exponent on what is left of the strand | `LIFE.JELLY.STRANDS.FADE` | 0.4 |
| How far a strand's tip sways, metres | `LIFE.JELLY.STRANDS.SWAY_M` | 1.8 |
| Seconds one sway of a strand takes | `LIFE.JELLY.STRANDS.SWAY_PERIOD_S` | 7 |
| How far its tip trails behind the drift, metres | `LIFE.JELLY.STRANDS.TRAIL_M` | 5 |
| Width of the glow round the bell, metres | `LIFE.JELLY.HALO.SIZE_M` | 15 |
| That glow at its centre | `LIFE.JELLY.HALO.LEVEL` | 0.03 |
| Seconds a stroke of the bell | `LIFE.JELLY.SWIM.PERIOD_S` | 5.5 |
| Share of its radius a stroke draws the lip in | `LIFE.JELLY.SWIM.SQUEEZE` | 0.16 |
| Seconds between two waves of light | `LIFE.JELLY.PULSE.PERIOD_S` | 9 |
| Speed of a wave along the body, metres a second | `LIFE.JELLY.PULSE.SPEED_MPS` | 5 |
| Width of a wave, metres | `LIFE.JELLY.PULSE.WIDTH_M` | 3.5 |
| How far over the crown a wave starts, in its widths | `LIFE.JELLY.PULSE.LEAD` | 2 |
| What a wave adds, as a share of the light it passes | `LIFE.JELLY.PULSE.GAIN` | 0.6 |
| Seconds one jelly's clock runs ahead of the last's | `LIFE.JELLY.STAGGER_S` | 19.75 |

#### A far bloom of lanterns

*Accepted on 13 December 2026, by the owner, on the named GPU's Home frame
([#1939](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1939), #1859; [issue-1859](screenshots/issue-1859/README.md)). Its one number is
SPEC: the table at this section's foot and `HIGH_GRAPHICS.LIFE.JELLY.FAR`
(`packages/shared/src/constants.ts`) say the same thing, and
`packages/frontend/test/highSpec.test.ts` holds them together. Where the river runs,
`FREE_WATER_HIGH_LIFE.BLOOM`, stays TUNABLE, as the manta's loop has since its acceptance
([free-water-slice.md](free-water-slice.md) §5).
[issue-1837](screenshots/issue-1837/README.md) offered it with its frames and did not
build it. Its first cut drew a lantern as two points and no body. The owner saw that
cut's software frames and took six calls in session on 22 November 2026: whole lanterns,
120 of them, on the ellipse, in procession clockwise, with a softer wave, and a
Tetherjelly field staged beside the river before it merges. The same day, on the second
cut's software frames, the owner left the river from Home and from Survey as they
stood, left a lantern keeping its depth and leaning its own way, found a mark readable
among the lanterns, ruled that the bloom may go on a map that has fields, and asked that
its movement be thought through as the ocean's currents and turbulence. None of that was acceptance, which came on the named
GPU's frames. Three calls were the author's, taken in the open here: the eddy, with its
numbers and its loop closing, where the staged field stands, and that the page carries
no timing run. The owner saw the third cut's clip the same day and left all three as
they stood, which is not acceptance either.*

From Home's eye the bowl beyond the fleet was empty water, and the five lanterns hung
over the fleet's start alone. A river of 120 lanterns now drifts far out over the bowl
([free-water-slice.md](free-water-slice.md) §5, "A far bloom over the bowl").

- **A far lantern is a whole lantern.** Each is `env-drift-jelly` as the five by the
  fleet are ([A jelly is a lantern](#a-jelly-is-a-lantern)): the bell a membrane, its
  seats, its eighteen strands of beads and the glow round it. Three readings were
  written. **Points alone** was the first cut: a soft disc for the bell and a glow
  round it, at no triangle. From 400 m it was a disc with no bell and no strands.
  **None** leaves the bowl the dark it is. **Whole lanterns** is the owner's call. The
  river costs 71,280 triangles and 39,720 points, and High's frame stands at up to
  835,327 with it, of the 900,000 the crater's cap then was
  ([free-water-slice.md](free-water-slice.md) §7).
- **There are 120.** The owner's count, against 30, 60 and 200. From Home's eye a bell
  is 4 to 7 px across, so a river needs enough of them to read as one, and 200 would
  leave every later step 17,000 triangles.
- **It is no draw of its own.** The river's lanterns are instances of the jelly's own
  file, after the five in its list, so its bells are the two draws the five already
  take and its points are in the lantern's cloud. High's draw calls and passes are
  what they were.
- **A lantern's lights are hung by the card, and no frame writes one.** A lantern
  carries 331 points. #1837 wrote each one's place on the CPU every frame, and drew its
  hashes, powers and sine again to do it: 9 ms of a frame for 125 jellies, in Node on
  the machine that built this. Keeping what never changes made that 2 ms
  ([beads.mjs](screenshots/issue-1859/beads.mjs)). But Ventfront stands 288 of them
  (#2367), and on the named GPU's machine they still took 5 of a frame's 10.45 ms: a
  match dropped frames that `main` kept
  ([#2404](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2404)). So one
  jelly's points stand still in memory, an instance a jelly, and the vertex program
  places them: by the matrix the bell is drawn with, and a table of each strand's
  bearing, length and phase and each bead's own share of its level. Every light stands
  where the CPU put it, to a millimetre
  ([lanterns.mjs](screenshots/issue-2367/lanterns.mjs)), so no frame moves.
- **The water fades it.** From Home's eye 92 of the 120 stand in the frame, 1,316 to
  2,453 m off, where the water leaves 0.59 to 0.16 of a lantern's light, so the river's
  far end goes out into the dark and no edge is drawn. A bell draws 3.6 to 6.8 px
  there. A bead is half a pixel or less, so it is drawn at the 1.6 px floor with its
  level cut by the area gained
  ([Life in the world's light](#life-in-the-worlds-light)), and a lantern's strands
  read from there as a faint fall under its bell. From the Close eye, whose water
  reaches 630 m, 0.08 is left at most. From Survey's 10 km a bell is under a pixel,
  but its points are not. On a software rasteriser's Survey frame they read 16 to 128 of
  255, over a bowl whose survey ink reads 11 at the median and under a ring's stroke at
  184 ([issue-2015](screenshots/issue-2015/README.md)). Which line
  [free-water-slice.md](free-water-slice.md) §7's Survey row means, or whether it reaches
  world light at all ([map-visuals.md](map-visuals.md) §5), is the owner's call
  ([#2037](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2037)).
- **The river runs along the bowl's north half, on a loop that is no circle.** Three
  shapes were written, each read by what Home's eye holds of it
  ([river.mjs](screenshots/issue-1859/river.mjs)). **A circle about the crater's
  centre** shows that eye 68 of the 120, in the last 190 px of the frame. **A circle in
  the bowl's north-west** shows it 91, in the last 370 px: a hook at the frame's edge.
  **An ellipse along the north half** is the owner's call: 89, across 475 px, its west
  end toward that eye and both its sides running off east into the dark. Each of the
  three is the same list on the shape's plain line; with the eddy's pace, below, the
  ellipse shows that eye 92. It is the one loop of the fixture that is no circle. The river fills 230 degrees of it, thickest at
  its middle and thinning to both ends: a river with a head and a tail, where a full
  loop would read from Survey as a ring, and a ring there is a hull's.
- **It is a procession, clockwise.** The owner's call, against the same river turned
  the other way and against each lantern on a small loop of its own, which holds the
  river's place in Home's frame all match and reads as a bloom hanging, not a river
  flowing. Every lantern heads the way it travels, with its strands trailing behind it.
- **It is carried round the eddy over the bowl.** The owner saw the procession's clip and
  asked that its movement be thought through as the ocean's currents and turbulence.
  What follows is the author's reading of that, which the owner saw in the third cut's
  clip and left. The
  fixture writes one current, east, which the kelp leans to
  ([free-water-slice.md](free-water-slice.md) §5, "No rows"), and the kelp stands in
  the garden, along the bowl's north side. The reading: the stream runs over the
  garden, and the water over the bowl south of it is slower. Where a stream runs beside
  slower water the two shear, and the shear on the south flank of an eastward stream
  turns clockwise seen from above, fastest beside the stream. That is how the
  procession already went and how every loop of the fixture turns, so the direction
  stands, and the south side running west is the eddy's far side coming back. Nothing
  walls it in: at the lanterns' 150 to 230 m the garden's water and the bowl's are one
  open layer. That the loop closes is the author's choice for the frame. What changed
  is how it moves, in three things an eddy has and a ring turning does not:
  - **Its pace is uneven.** Beside the stream, at the loop's north point, a lantern
    makes 0.57 m/s, and coming back along the south side 0.32. A lap is still 13,500 s
    and 0.32 m/s on the average, against a drifting jelly's 0.31 on its own loop.
  - **Its width is uneven the other way**, as slower water is wider: a lantern keeps up
    to 57 m off the river's line by the north point and up to 104 m by the south.
  - **No lantern holds a fixed station.** Each wanders across the flow, 8 to 20 m
    either way, once in 10 to 25 minutes, each on a rhythm of its own, and heads where
    that carries it. A river whose lanterns all kept station turned as one rigid ring.

  Three readings were written. **Turn it the other way** runs its near side against
  the stream beside it. **A river that does not close**, east with the stream and
  gone, is the truer of open water, and leaves the bowl empty behind it or has to be
  fed. **A closed eddy** is taken. Its
  three numbers are the author's and TUNABLE: how much faster the stream side runs,
  0.3 of the lap's pace, how much wider the far side is, 0.4, and the wander. After
  an hour the river's middle stands far along the loop's north side, and Home's eye
  holds 55 of the 120.
- **A lantern of it keeps its depth and leans its own way.** The author's, and left by
  the owner on the second cut's frames. The five by the fleet rise and sink 10 m a lap
  and lean 12 degrees into their turn. On a loop 1.9 km long there is no turn to lean
  into and a lap is hours, so a lantern of the river hangs at the depth it was drawn,
  150 to 230 m, and leans up to 12 degrees either way, each its own.
- **Its wave of light is a third of a lantern's by the fleet.** The owner's call. A
  lantern strokes its bell, sways its strands and takes a wave of light down its body
  once in 9 s. From Home's range the stroke and the sway are under a pixel, so the
  wave is what shows. Three readings were written. **The whole wave**, 60%, on 120
  lanterns out of step is about 13 flashes a second along the river, the busy frame
  the issue names as its risk. **No wave** is a steady river beside five that flash.
  **A softer wave**, 20%, is taken: a shimmer. A lantern's clock still runs 19.75 s
  ahead of the last's in the list, which spreads the 125 over 36 moments of the wave a
  quarter of a second apart, so no flash of the river is a flash of all of it. The
  stroke and the sway are the five's own, for a camera that comes near.
- **It moves, and for nothing** (limit 4). The list is drawn once from the fixture's
  seed and is the same for every client. It drifts on the shared match time alone. No
  hull, shot, ping or camera starts, hurries, gathers or brightens it, and reduced
  motion holds it where the match's start stands it, with no wave on any body.
- **It is not a Tetherjelly field, and a field is staged beside it to show that.** One
  lantern was held apart from a field's bell by being alone and adrift
  ([A jelly is a lantern](#a-jelly-is-a-lantern)), and 120 together are not alone. A
  field is public chart data that a commander plans by
  ([map-visuals.md](map-visuals.md) §8), so a river read as one would be a false
  chart. The crater's simulation authors no field. Three readings were written. **Rule
  the bloom off any map that stands a field** costs nothing and shows nothing.
  **Trust hue and form** rests on frames that hold no field. **Stage both** is the
  owner's call. Where it stands is the author's: the study stands the client's own
  figure of a field inside the river's loop by its west end, where the river is
  thickest and passes it on three sides
  ([issue-1859](screenshots/issue-1859/README.md#a-tetherjelly-field-beside-the-river)).
  The staged field is a figure and no field: no server holds it, and it bends no sound.
  What stands between the two in that frame: a field is a rim 250 m in radius and nine
  bells, each a dome, a rim and tentacles in pale dots, 44 m across, in the fauna
  colour on the tactical layer, and it stands where the map puts it. A lantern is a
  lit skin 6 m across over beads, in `jelly-lantern`, and adrift. The owner saw the
  pair on the second cut's software frames and ruled that the bloom may go on a map
  that has fields, so no rule keeps it off one. The owner also found the field hard to
  identify even with no lantern by it. That is the field's own mark, on the tactical
  layer, which this step does not touch:
  [#1882](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1882) holds it.
- **No mark, lamp or halo is touched.** With the fleet at
  rest no ring stands in the water it crosses from Home's eye. The Corvette sent out
  under it is staged
  ([issue-1859](screenshots/issue-1859/README.md#gate-7-and-the-limits)): a mark is
  drawn over the world, so its ring's stroke reads what it read over the unlit one, with
  22 bells inside the ring and 1 across its stroke on the second cut, and 23 and 2
  since the river's top moved out of the Lid (#1858). The owner looked at the second
  cut's staged frame against gate 7's three questions: the ring is found straight away,
  its loudness arc reads as easily as with no lantern by it, and no lantern looks like
  a contact or a mark. That is a glance at a software frame; the named GPU's is still
  owed.

`packages/frontend/test/farBloom.test.ts` holds the river over the bowl a whole lap
long, its list, its seed, the eddy's direction, pace, width and wander, and its softer
wave,
`packages/frontend/test/jellyLight.test.ts` holds that no frame writes a lantern's lights,
and `packages/frontend/test/tutorialLoading.test.mjs` counts the river's lanterns in the
crater, and holds it under reduced motion.

| What | Constant | Value |
| --- | --- | --- |
| What a wave of light adds as it passes a lantern of the river, as a share of the light it passes | `LIFE.JELLY.FAR.PULSE_GAIN` | 0.2 |

Where the river runs, its count and its pace are
[free-water-slice.md](free-water-slice.md) §5's.

#### A lantern lights what passes it

*Accepted on 17 December 2026, by the owner, on the named GPU's frames of a Light Scout
ordered under a lantern and the manta's pass
([#1861](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1861);
[issue-2175](screenshots/issue-2175/README.md)). Its numbers are SPEC: the table at this
section's foot and `HIGH_GRAPHICS.LIFE.JELLY.SPILL` say the same, and
`packages/frontend/test/highSpec.test.ts` holds the two together. The owner
chose the receivers in the issue's thread on 24 November 2026: own hulls' cladding and
the decorative bodies, the manta included, reopening what
[#1814](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1814) left closed for
a hull.*

A lantern reads as light, and until this step it lit nothing: a fish could cross a
bell's glow and stay dark, and a keel could pass under one with no trace of it on the
plating, which reads as a figure pasted over the water rather than a light in it. So at
High a drifting jelly's bell is a small source to what passes within its reach, the way
an own hull's searchlight already is to a body that swims through the beam.

- **The reach is 30 true metres, and the fleet at rest is out of it by construction.**
  The drawn depth axis is compressed (`DEPTH_VISUAL_M_PER_M`, 0.22 of a metre drawn per
  metre of depth), so the falloff unstretches the vertical gap and measures game metres,
  not render metres. The deepest lantern by the fleet hangs at 210 m
  (`FREE_WATER_HIGH_LIFE.JELLIES`) and the river's floor at 230 m
  (`FREE_WATER_HIGH_LIFE.BLOOM`), over hulls that rest at 300 m
  ([free-water-slice.md](free-water-slice.md) §9): 70 true metres of water, more than
  twice the reach, so an idle fleet takes nothing and the light is seen only on what
  *moves* through it — a hull ordered up past a bell, or a body whose authored loop
  crosses one. Measured in drawn metres the same gap is 15.4, and the resting fleet
  would sit lit inside it; the unstretch is what keeps the claim true.
- **Three skins take it, each at its own share.** An own model's cladding — a hull's,
  and a structure's, which wears the same cladding program — takes it at `SPILL.HULL`
  of the level, in two terms: one through the surface's diffuse response,
  wrapped `SPILL.WRAP` past the terminator, and `SPILL.THROUGH` of the wash besides as
  the water's own scatter at the skin, never multiplied by the ink. The ink is dark and
  a bell is often behind the plate: plain diffuse reflection alone left the passing
  keel almost indistinguishable from an unlit one. A body of the crater's life — a fish, the
  manta — takes the same wrapped wash at `SPILL.BODY`. And a neighbouring lantern's own
  skin takes it at `SPILL.MEMBRANE`, by where the skin stands and not which way it
  faces, since a thin lit skin is lit through as much as on; never its own bell's
  light, which is the skin's own glow already, so a lone lantern is exactly what it
  was.
- **What it never touches.** A lamp — the patch refuses a material that emits, so a
  lamp's light stays its SIG's (gate 3). The tactical layer and every contact (limit 2).
  A jelly's own beads, seats and halo, which are sources and not surfaces. And the comb
  jellies, by construction rather than by a patched exemption: no comb's axis swings
  shallower than 432 m
  ([A comb jelly is eight seams of light](#a-comb-jelly-is-eight-seams-of-light)),
  202 true metres below the deepest lantern, more than six reaches of empty water, so
  their program carries no receiver it could never feel.
- **It breathes with its bell's wave.** The level a lantern casts swells as the wave of
  light passes its bell, the whole wave on a lantern by the fleet and the softer one on
  the river's ([A far bloom of lanterns](#a-far-bloom-of-lanterns)), on the shared match
  clock and on nothing a match does (limit 4). Reduced motion holds it steady.
- **One table, every client, bounded by space and not by the camera.** 125 lanterns
  drift and every one is in the table, one slot per bell. No camera picks: a first cut
  handed the programs the eight nearest the eye, and a keel beside a bell went dark
  whenever eight unrelated bells stood nearer the lens, lighting that popped as the eye
  moved and differed with where it stood (limit 4). What bounds a fragment's cost is
  space instead: a sphere encloses each group of eight slots and their reach. An
  outside face skips the entire group. The river's slots are seeded, not spatially
  sorted, so spheres can overlap: at most 16 sphere tests and eight bells per open group.

Why a lit hull still reads as its SIG lamps say: the light is the world's own, in
`jelly-lantern`, placed by the fixture and identical for every client (limits 2 to 4),
and nothing of the hull's loudness is in the term — a hull on Silent Running takes
exactly the light a loud one takes. Its lamps, halo, collar and searchlights still
follow their own SIG rules, and the HUD reports its loudness directly. See the
[Close frame and the ordered scout](screenshots/issue-1861/README.md).

`packages/frontend/test/lanternSpill.test.ts` holds the reach in true metres against
every authored hang and the 300 m rest, the falloff's shape, the table camera-free —
a keel stays lit beside a bell even with twenty others near the eye — the group cull lossless and the
self-skip;
`packages/frontend/test/hullLight.test.ts`, `lifeLight.test.ts` and `jellyLight.test.ts`
hold each receiver's program.

| What | Constant | Value |
| --- | --- | --- |
| The reach, in true metres | `LIFE.JELLY.SPILL.REACH_M` | 30 |
| The soft core, so the light at the bell is finite | `LIFE.JELLY.SPILL.CORE_M` | 10 |
| The level square to the bell at no distance | `LIFE.JELLY.SPILL.LEVEL` | 4 |
| An own model's share | `LIFE.JELLY.SPILL.HULL` | 0.6 |
| A body's share | `LIFE.JELLY.SPILL.BODY` | 1 |
| A neighbouring membrane's share | `LIFE.JELLY.SPILL.MEMBRANE` | 0.3 |
| How far the lit term wraps past the terminator | `LIFE.JELLY.SPILL.WRAP` | 0.6 |
| The wash as the water's own scatter, never times the ink | `LIFE.JELLY.SPILL.THROUGH` | 0.35 |

#### A comb jelly is eight seams of light

*Accepted on 13 December 2026, by the owner, on the named GPU's Close and Home frames
([#1939](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1939), #1858; [issue-1858](screenshots/issue-1858/README.md#the-deep-body)). The
owner commissioned the body and its hue in session on 27 November 2026. Its numbers are
SPEC: the table at this section's foot and `HIGH_GRAPHICS.LIFE.COMB`
(`packages/shared/src/constants.ts`) say the same thing, and
`packages/frontend/test/highSpec.test.ts` holds them together. Where the six glide,
`FREE_WATER_HIGH_LIFE.COMBS`, stays TUNABLE
([free-water-slice.md](free-water-slice.md) §5).*

The crater's life tells depth by band
([free-water-slice.md](free-water-slice.md) §5, "Life by depth band"), and a band is told
by what lives in it. Over the Shelf's 400 m line that is the lantern. Under it is
`env-comb-jelly`, the deep body: light as the lantern is, and its opposite in every line
a glance takes.

- **It is an upright egg, and no bell.** Three forms were written for the owner. **A
  crown jelly**, a flat disc with a ring of level arms, is nearest the target's jellies,
  and a dome over a rim is the Tetherjelly stipple's own figure. **A siphonophore**, a
  hanging chain of bells, is no bell at all, and a dotted line of light in the water can
  read as a tether or a track. **A comb jelly** is taken: taller than it is wide where
  the lantern is twice as wide as tall, closed everywhere, with nothing under it and
  nothing that trails.
- **Its skin is a membrane, a fainter one.** Each face adds its light to what is behind
  it and hides nothing, both sides drawn, brightest at the edge, as the lantern's bell
  is ([A jelly is a lantern](#a-jelly-is-a-lantern)), at under half the bell's levels.
  It reads by its outline. The file emits nothing and is flat-shaded stone at intake;
  the renderer gives the skin one normal a vertex.
- **Its eight comb rows are the light.** The file marks each as a dark ridge down one
  meridian, 45 degrees from the next. At High a ridge is the same membrane at eight
  times the skin's level, and eight points of the world pass stand evenly along it,
  each never narrower than its floor: a comb plate is 0.41 m across at its widest and
  0.13 m tall, two or three pixels from the Close eye's nearest and under one from
  Home's, and a seam of beads still reads there. One soft disc 9 m
  across is the glow in the water round the body. The body is a membrane, so the far
  rows show through the near skin, and an eye sees all eight.
- **Its light is a token of its own, `comb-light`, and a palette's**
  ([style-neon-noir.md](style-neon-noir.md#world-light--the-terrain-carve-outs)): a
  sulphur lime in the standard palette, the second hue of the crater's life, so a hue
  tells depth. The owner took the lime over the target's blue, which is the contact
  tiers' family. It keeps the lantern's floor, 25 dE from every navy's inks, every
  contact tier, both chrome neons and `neon-violet`, and stands as far from its own
  palette's lantern, to the eye that palette serves. All four hold it. A comb jelly
  follows a palette changed mid-match.
- **One thing moves, and for nothing** (limit 4). A comb jelly swims by the beating of
  its comb plates, in waves, and the waves are what catch light. Crests of light run
  down the rows from the upper pole, 2.6 m apart, one passing a point every 4.5 s, each
  adding 90% to what it passes. Each body's clock runs 5.25 s ahead of the last's,
  which spreads the six evenly through a period, 0.75 s apart. It does not stroke: the
  body keeps its shape, which is one more thing between it and the lantern. No hull,
  shot, ping or camera starts, hurries or brightens a crest, and reduced motion holds
  it, every row at its resting level.
- **It stands under the lanterns' level.** On the Close frame, held, the six read 98
  to 133 of 255 at their brightest pixel against open water, from 238 to 522 m, and 147
  where one stands before the vent's light. The five lanterns read 150 to 214 in the
  same frame, read the same way. From Home's eye the six read 73 to 95, and the
  lanterns 105 to 140 clear of the vent's light: a comb jelly there is an olive fleck 7
  to 9 px tall, found by its hue and not by its light. The first cut stood a row's
  ridge at 0.2 and a bead at 0.24, and its nearest body read 181, level with a lantern
  and yellow where the curve clipped its red and green together; at half that it is a
  lime. The held frames show no crest, which adds 90% as it passes. Those are a software
  rasteriser's readings ([issue-1858](screenshots/issue-1858/README.md#the-deep-body)),
  and whether a body this dim tells depth from Home is the owner's glance on the named
  GPU.
- **It is not the lantern, and not the Tetherjelly's figure.** A field's stipple bell is
  a dome over a rim with trailing tentacles ([map-visuals.md](map-visuals.md) §8), and
  the lantern stands nearer that figure than any body here
  ([A jelly is a lantern](#a-jelly-is-a-lantern)). The comb jelly has no dome, no rim
  and nothing that trails: a closed egg 1.42 times as tall as it is wide, lit along
  eight meridians, a twelfth as wide as a stipple bell, in a hue that is neither the
  fauna colour nor the lantern's. No view of it is an open bell's crescent.
- **No mark, lamp or halo is touched.** Its mouth, a dark band under the egg
  in the rows' material, is left undrawn: light cannot draw dark.

`packages/frontend/test/combLight.test.ts` holds the two templates apart, the membrane's
blend and pass, the patch's anchors, the rows read off the file, the points a body
hangs and what reduced motion holds. `packages/frontend/test/palette.test.ts` holds the
token's floors in all four palettes, `packages/frontend/test/freeWaterDecoration.test.ts`
each body under the line all lap, and `packages/frontend/test/tutorialLoading.test.mjs`
counts them in the crater.

| What | Constant | Value |
| --- | --- | --- |
| Light a face of the skin square to the eye gives, in the renderer's linear units | `LIFE.COMB.SKIN.LEVEL` | 0.012 |
| What a face edge-on adds | `LIFE.COMB.SKIN.RIM` | 0.07 |
| How fast that falls toward the face: the exponent on one less the cosine | `LIFE.COMB.SKIN.RIM_POWER` | 2.2 |
| Light a comb row's ridge gives | `LIFE.COMB.ROWS.LEVEL` | 0.1 |
| Points of light a row | `LIFE.COMB.ROWS.BEADS` | 8 |
| Width of one, metres | `LIFE.COMB.ROWS.SIZE_M` | 0.34 |
| Its light at its centre, at rest | `LIFE.COMB.ROWS.BEAD` | 0.12 |
| Width of the glow round the body, metres | `LIFE.COMB.HALO.SIZE_M` | 9 |
| That glow at its centre | `LIFE.COMB.HALO.LEVEL` | 0.014 |
| Metres between two crests of light on a row | `LIFE.COMB.WAVE.LENGTH_M` | 2.6 |
| Seconds between two crests passing a point | `LIFE.COMB.WAVE.PERIOD_S` | 4.5 |
| How narrow a crest is: the exponent on its raised cosine | `LIFE.COMB.WAVE.SHARP` | 3 |
| What a crest adds, as a share of the light it passes | `LIFE.COMB.WAVE.GAIN` | 0.9 |
| Seconds one body's clock runs ahead of the last's | `LIFE.COMB.STAGGER_S` | 5.25 |

#### A manta shows its belly

*Accepted on 24 November 2026, by the owner in session, on the named GPU's Close frame
([#1867](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1867), #1870;
[issue-1891](screenshots/issue-1891/README.md#on-the-named-gpu)). Its numbers are SPEC:
the table at this section's foot and `HIGH_GRAPHICS.LIFE.MANTA`
(`packages/shared/src/constants.ts`) say the same thing, and
`packages/frontend/test/highSpec.test.ts` holds them together. The owner named its
target in session on 21 November 2026 ([target-manta.jpg](screenshots/issue-1867/target-manta.jpg)), a manta seen from below,
and took three calls before any frame: the photograph is committed, the manta is a new
model of its own, and it keeps the rim ray's 18 m. Five more were taken in
the open on the way: its belly's register, the light through its wings, its smoothed
skin, its stroke, and its triangles. The owner kept all five with the frame, and the
pale belly on darker water that reverses the target's figure.*

The target's manta is a pale belly over the eye, its gill slits and blotches dark on it
and its thin margins the palest of it. `env-rim-manta` is a body in the world's
light, as a fish is ([Life in the world's light](#life-in-the-worlds-light)), with four
things a fish has not. Where it glides is
[free-water-slice.md](free-water-slice.md) §5's.

- **Its belly has a register of its own.** A face that looks down takes the Lid's glow
  at its horizon share, 0.3 of what a face looking up takes, and from 95 m of drawn
  height over the rim an eighth of whatever pool lies under it. At a body's 0.16 the
  belly drew as a silhouette darker than the water behind it, on the software frames 13
  of 255 against the water's 38. Three
  readings were written. **A body's 0.16** keeps
  [the cladding's ceiling](#life-in-the-worlds-light) and loses the target. **A light
  under the manta** would be a source the map does not place, there for one body.
  **The belly's own albedo, 0.7** is taken: a manta's underside is white, and it is the
  one skin of the crater's life over a vessel's cladding. Its back and its marks keep
  the file's ratio, 0.2 of the belly, so the back stands at 0.14, under a fish's flank.
  The owner read a belly that pale beside a hull as clear of gate 3's reading of the
  hull: it is paler than a hull's cladding and it is no lamp, with no glow, no halo and
  no ring. A silver flank at 0.4 was turned down for a fish because it blooms
  white in a beam. A bow beam is thrown down and the manta swims 131 to
  199 m deep, over the hulls' 300 m, so at rest no bow beam reaches it. A hull ordered
  above it can put it in one, where a belly at 0.7 takes half the beam, and no frame of
  that is taken. No beam looks up now: every beam a hull throws looks at the floor
  ([A beam from each lamp](#a-beam-from-each-lamp)). The reading of a belly at 0.7 in a
  mast beam, owed to #1637's run since 28 November, falls away until a second beam is
  thrown.
- **The Lid's glow comes through its wings.** A wing is centimetres thick at its margin
  and the body 1.5 m at its centre. A face that looks down takes, beside the rest, the
  Lid's glow that stands on the back over it, less what the body between keeps: all of
  it through a skin of no thickness, 1/e of it through 0.5 m. So the margins and the
  tips are the palest of the belly and the centre the darkest. That is the target's
  backlit edge and the reverse of its grey: the target's belly is palest at its centre
  and greys toward its trailing margin and tips. Three readings were written. **No light
  through the wing** leaves the whole belly at one level, under the Lid's horizon share
  alone; no frame of it at this register was taken. **A grey margin painted by the renderer** is a pattern the file
  does not carry. **The light through the wing** is taken, for a thin thing in lit
  water. It is the Lid's own light in the Lid's token, on a face only by how far it looks down. No
  source is new, and nothing answers a hull (limits 3 and 4). The thickness is read off
  the file once, a plumb line through each vertex, when the template is built.
- **Its skin is smooth**, a call the owner kept, with the fine unpushed
  facets Block 4 lets its file have for it. Three readings were written. **Flat facets
  under 800 triangles**, as every prop's, are plates on a body 280 px across. **Normals
  authored in the file** would leave the kit's one way of writing a prop, flat and
  unindexed (`tools/hull-models/kit.mjs` `faceted`). **Fine facets with no
  corner pushed, smoothed by the renderer** is taken, as a jelly's bell is. The file is
  flat-shaded, as the kit writes every prop, and 95 m from the eye each facet of a body
  18 m across drew as a plate. The renderer
  gives every vertex one normal across the faces that meet at it, belly and back
  together, as it does [a jelly's bell](#a-jelly-is-a-lantern), and leaves an edge
  sharper than 60 degrees an edge, which keeps the wing's trailing edge. No vertex moves.
- **Its wings stroke, and for nothing** (limit 4). Three readings were written. **A
  still glide in the file's pose**, as the rim ray's, is a model towed across the frame
  at 95 m. **The whole body bobbing** moves a manta as a
  float moves. **A wave out along each wing** is taken: High lets the world move
  smoothly ([What the world layer may do at High](#what-the-world-layer-may-do-at-high)).
  A wave runs out along each wing from
  the body's edge, 2.3 m from the centreline, to the tip, once in 7 s: the tip swings
  1.6 m either way about the file's pose, 1.2 radians behind the root. The centre body
  is still, and the head, the mouth, the gill slits and the tail's root with it. It runs
  on the shared match time. No hull, shot, ping or camera starts, hurries or stills it,
  and reduced motion holds the file's pose.
- **Its marks are the file's.** The gill slits, the blotches and the mouth are geometry
  in the back's material, 4 cm proud of the belly
  ([asset-prompts-3d.md](asset-prompts-3d.md), Block 4). The renderer draws no pattern
  of its own. The blotches are not mirrored port to starboard, as the target's are not.
- **It is 2,689 triangles**, over the 800 Block 4 fences a prop at, in a row allowed
  4,000. Two readings were written. **Under 800**, as the rim ray is, is a body of
  plates once it is 280 px across. **One body near the eye** is taken, as
  the kelp stand's 9,000 were for a forest. The frame stood at up to 764,047 with
  it, of the 900,000 its cap then was ([free-water-slice.md](free-water-slice.md) §9).
- **What the target shows and this does not.** The target's manta is a mid tone
  against brighter water, the light behind it. Here it is the reverse, a pale belly on
  darker water: on the software frames 81 of 255 against the water's 42. There is no sun
  below the Lid (limit 1), and the Lid's glow at 170 m lights no water behind the manta
  brighter than its belly; the belly's register, above, is where that was decided. The
  target's wingtips curl, and the file's are rounded off in plan and rise 0.39 m in
  their last tenth. The target's lobes and pelvic fins are
  pale underneath, and the file builds each whole in the back's material, so from below
  they are dark. The target's belly greys toward the wings' trailing margin and tips,
  and here the margin is the palest of it, by the light through it. Its blotches are
  many small round dots and broad smudges, and the file's are seventeen angular ones.
  A gill slit is 0.11 to 0.14 m wide, about 2 px at the loop's near side and under one
  at its far side, so the marks read on the near part of the lap alone. None is built,
  and each is the owner's to ask for.
- **It carries no light, and no mark, lamp or halo is touched.**

`packages/frontend/test/mantaWing.test.ts` holds the two templates apart, the belly's
register and the back's ratio, the skin, the thickness, the stroke and what reduced
motion holds, and the patch's anchors. `packages/frontend/test/freeWaterDecoration.test.ts`
holds its glide and what the Close eye sees of it.

| What | Constant | Value |
| --- | --- | --- |
| Linear luminance the belly's material is lifted to | `LIFE.MANTA.BELLY.ALBEDO` | 0.7 |
| Share of the Lid's glow on the back that a skin of no thickness lets through to a face looking straight down | `LIFE.MANTA.BELLY.THROUGH` | 1 |
| Thickness of body at which that has fallen to 1/e, metres | `LIFE.MANTA.BELLY.THROUGH_M` | 0.5 |
| The sharpest edge the skin is smoothed across, degrees | `LIFE.MANTA.CREASE_DEG` | 60 |
| Seconds a stroke of the wings | `LIFE.MANTA.STROKE.PERIOD_S` | 7 |
| How far a tip swings either way, metres | `LIFE.MANTA.STROKE.LIFT_M` | 1.6 |
| Where the stroke starts, metres from the centreline | `LIFE.MANTA.STROKE.ROOT_M` | 2.3 |
| How the swing grows out along the wing: the exponent on the way out | `LIFE.MANTA.STROKE.POWER` | 1.7 |
| How far the tip runs behind the root, radians | `LIFE.MANTA.STROKE.LAG` | 1.2 |

#### The vents at work

*Accepted on 17 December 2026, by the owner, on the named GPU's frames of the crater's
stand and of Ventfront Divide's field
([#1837](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1837),
[#1853](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1853);
[issue-2175](screenshots/issue-2175/README.md); the build's
[issue-1837](screenshots/issue-1837/README.md)). Its numbers are SPEC: the table at this
section's foot and `HIGH_GRAPHICS.VENT` say the same, and
`packages/frontend/test/highSpec.test.ts` holds the two together. Where the stand stands
(`FREE_WATER_HIGH_VENTS`) stays TUNABLE, as High's life's slots do. This is the step's
second instalment. The owner's call
of 20 November 2026 put an authored vent stand on the crater's rim. Three more calls were
taken in the open with the first frames, and the acceptance took them: what a chimney
breathes at High, which chimneys breathe it, and where the crater's stand is. The second was
overturned by the round's critic, and the owner then took it on a frame of a vent field
([#1853](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1853);
[issue-1853](screenshots/issue-1853/README.md)), as written under it.*

A chimney breathes steam as world light: puffs in the vent's own colour on the canvas,
stepped on the 5 Hz grid ([style-neon-noir.md](style-neon-noir.md) "World light"). In a
match the world round it is lit, and a column of steam the colour of a lamp stood in it
as a second light beside the vent's own. This step draws a chimney's breath
another way.

- **A chimney's breath is matter, and shows by the light on it.** Three readings were
  written. **The steam as it was** keeps the canvas pass untouched, and leaves a
  column that no searchlight, pool or water reaches. **Lit matter in the world pass** is
  taken: one draw of soft puffs, scene-referred, so the water takes a column with
  distance and the bloom and the grade reach it. **Both** draws two columns on one
  stack. A puff sends on a fourteenth of the light that falls on its centre.
- **Three lights fall on it.** The vent's own, in `vent-ember`, from the mouth under the
  puff: strongest where the column leaves the stack and halved 14 m up, so a column is
  amber at its foot. The Lid's glow, as a face looking half up takes it at that depth: a
  faint cold grey above. And an own hull's searchlight that crosses it, in the navy's
  glow, less what the ground and a hull hide of the beam
  ([An own hull's searchlight](#an-own-hulls-searchlight)). No contact lights one
  (limit 2).
- **It rises straight, opens evenly and moves smoothly.** A column climbs up to 130 m
  in 18 s, fast out of the mouth and slowing, and opens 16 m about its own axis by the
  top, each puff along the bearing it formed on. It leans nowhere: a column that leaned
  would state a current ([map-visuals.md](map-visuals.md) §8). The 5 Hz step is released
  with the grid
  ([What the world layer may do at High](#what-the-world-layer-may-do-at-high)), and
  reduced motion holds the clock, so each column stands still.
- **It answers nothing** (limit 4). A column stands where the map stands a chimney, and
  a puff's line, phase and bearing are a hash of that placement. The acoustic veil drains
  it.
- **Every chimney a map stands breathes it.** Two readings were written. **Every
  chimney** was taken first, and #1837's critic overturned it: it changes every Thermal
  Vein, no frame showed one, and look work starts from a frame. **The crater's
  stand alone** stood in its place until a vent field had a frame. The owner took **every
  chimney** in session on 24 November 2026, on a software rasteriser's frames of the
  Ventfront Divide's middle vent field, the steam beside the smoke at four cameras, and
  named the target frame and its camera
  ([issue-1853](screenshots/issue-1853/README.md)). That names the target and is not the
  look's acceptance. Kept for good, the crater's stand alone would leave two readings of a
  vent in one match. So every chimney a match stands breathes lit smoke, and on the campaign
  board's chart, which has no light to show it by, the steam: one plume a stack, never both. The
  column's numbers are the crater's, unmoved. Over a field no hull listens to, a column
  reads faint: the acoustic veil drains it.
- **The crater's stand is between two hulls.** The fixture stands two chimneys and three
  basalt boulders ([free-water-slice.md](free-water-slice.md) §5, "High's own vents").
  Both chimneys lie in one 80 m cell of the `vent` family's lattice, so the stand is one
  source at √2 of a chimney's strength ([Step 1's numbers](#step-1s-numbers--spec)), and
  that light's volume is the widest thing the step draws. Three readings were written.
  **Among the hulls, 326 m from the Close eye**, was the first cut, of three chimneys:
  its volume filled the Close frame, hulls and rings in it. **By the garden, 1,041 m
  off**, puts the stand's light farthest from every ring, and draws a chimney 52 px tall
  at Close. **Between the Light Scout and the Corvette, 421 m off**, is taken: a chimney
  is 126 px tall at Close, where the stand fills the gap between the two hulls, as the
  target has its chimneys beside its hull.
- **Its light reaches two rings, and each still stands over it.** Read on the software
  frames against the same frames without the stand, along each ring's own circle. At
  Close the light lifts the ground under the Light Scout's ring on 35% of its arc, by 22
  of 255 at most, and under the Corvette's on 37%, by 33. At Home it is 55% and 55 for
  the Light Scout's, 36% and 76 for the Corvette's. The Harvester's is untouched. Where
  the ground is lifted, a ring's stroke stands 19 to 22 of 255 over the ground beside it
  at the median, where it stood 23 to 25 before. At Survey the fleet's three rings
  overlap one another, and the stand lies under them. A search of the rim ranked slots
  by a 60 m radius, where the stand's pool has fallen to a twenty-fifth of its peak: 16
  of 4,173 cleared every ring at Home and Close by that measure, none by more than
  18 px, and the frames show the light reaching well past it.
- **A mark over the stand's light is kept as built** (limit 6, gate 7): the owner kept
  the stand's light under the Light Scout's and the Corvette's rings on 24 November 2026,
  on the named GPU's Close frame (#1863). Nothing
  holds a mark over a volume by construction, and the limit refuses only a light a mark
  cannot be read over. The stand is the frame's brightest light, 231 to 234 of 255 at its
  core over four takes.
  Two of its numbers are this step's: both chimneys in one cell, which makes
  one source of √2 where two cells would make two, and the slot, which stays TUNABLE. The third is not: the
  `vent` family's strength is step 1's SPEC, accepted on frames that held no vent, and
  this is the first frame of one. If a ring cannot be read over it, that is what turns
  down, by this doc first.
- **A vent field at a low camera is kept as built.** On the Ventfront Divide's middle
  field, 900 m off at pitch 12, the stacks' pools merge into one bank of amber on a
  software rasteriser's frame; from 1,100 m at pitch 35 each keeps its own. The owner kept
  the `vent` family's strength on 29 November 2026, as the crater's stand was kept
  (#1863), until a frame on the named GPU says otherwise
  ([#1908](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1908)). It kept it
  again on the named GPU's frame of the field on 17 December 2026, accepting the step
  (#1853). A change turns the family down over a field, by this doc first.
- **A chimney stays a prop.** Beside the rig, its stone can catch an own hull's beam
  ([A searchlight on a standing prop](#a-searchlight-on-a-standing-prop)). Its emissive
  mouth is still the file's.

`packages/frontend/test/ventSmoke.test.ts` holds the column's shape, its three lights
and its clock, and `packages/frontend/test/tutorialLoading.test.mjs` holds the one plume
a stack at each quality. The third light has a frame since #1855: a beam staged across
both columns, beside the same hull silent
([issue-1855](screenshots/issue-1855/README.md#a-beam-across-the-plume)).

| What | Constant | Value |
| --- | --- | --- |
| Puffs a column | `VENT.PUFFS` | 30 |
| Seconds from the mouth to gone | `VENT.LIFE_S` | 18 |
| Height a column climbs, metres | `VENT.RISE_M` | 130 |
| Radius of the mouth a puff forms in, metres | `VENT.MOUTH_M` | 2.5 |
| How far a column opens about its axis by the top, metres | `VENT.SPREAD_M` | 16 |
| A puff's width at the mouth and at the top, metres | `VENT.SIZE_M` | 5, 24 |
| Share of the light on a puff it sends to the eye | `VENT.ALBEDO` | 0.07 |
| The vent's own light on a puff at the mouth, in the renderer's linear units | `VENT.GLOW` | 6 |
| Height over the mouth at which that has halved, metres | `VENT.GLOW_REACH_M` | 14 |

#### A storm

*In development. The owner picked it on 2 January 2027 from a software rasteriser's films of three
([#2643](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2643);
[issue-2643](screenshots/issue-2643/README.md)): the third, the whole storm, and of its red ring
the rim alone. They have not seen it on the named GPU. The numbers to tune are in
`HIGH_GRAPHICS.STORM`, all TUNABLE, but for how often it strikes, which is its sound's. The
shapes' own arithmetic is in `stormTime.ts`, `stormLight.ts`, `stormBank.ts` and `stormBodies.ts`.*

A resonance storm was a ring and a red tint. It is now the storm, in the water inside that ring,
by [hazards.md](hazards.md) §5's own four cues and a bank of silt that says where it ends:

- **The charge.** Veins of light run out over the floor from every crystal stand as it gathers,
  out to its edge as it sets in, and draw back as it dies. They open and close where they lie.
  Each stand keeps a pool of light, which comes up with the charge, beats, and goes with it. Where
  two stand close, one's runs into the other's. A band of veins closes along the storm's edge in
  the second it sets in. The charge lies on the floor and on nothing that stands over it.
- **The lightning.** Arcs leap off the stands: up into the water, over to another stand, and along
  the floor. It strikes as often as it sounds, 1.6 times a second as it starts to gather and 6
  once it stands ([audio-direction.md](audio-direction.md) §4, "A storm"). One in four is a great
  strike, as high as 210 drawn metres. It lights the ground, the hulls and the water round it,
  and nearly half of those that fall while the storm stands light the whole field. Two things
  strike besides, and make no sound of their own: two small bolts off other stands answer each
  great strike, and every stand crackles with sparks, which light nothing but themselves.
- **A ring of sound** leaves each great strike and runs out over the floor, 460 m in 1.5 s, and
  bends what it passes.
- **The crystals shake,** 1.2 m at the tip.
- **The debris.** Seventy splinters of stone lift off the floor as it gathers, and hang round the
  stands, where they start, stop and turn. They sink back as it dies. The biggest hang lowest, so
  none as high as a hull sails is large enough to hide one.
- **The bank.** Silt stands up along the storm's edge, about 105 drawn metres high, and boils
  where it stands. It is matter, and shows by the light on it: the Lid's glow on its tops, the
  charge under its foot and the strikes inside it. It lets by two fifths of what is behind it at
  the least, so a hull in it is a shape.

**It says where the storm is and how far on it is, and nothing else.** Its clock is public and no
hull moves it ([hazards.md](hazards.md) §1). Its veins, its bolts and the moments they strike come
of that clock, its id and the map, so it is one storm for every player, and it never says what it
hit. It builds for the 12 s it gathers, stands at one level for 30 s, since one that swelled would
promise an end, and dies away over 8 s. All of it ends at the 900 m it takes hull within. It takes
hull at every depth there, and depth is drawn at 0.22 of plan, so its height says nothing of how
high that goes.

**Its light is the crystals' own**, `crystal-seam` in the palette in use, and toward white only
where a bolt strikes ([style-neon-noir.md](style-neon-noir.md) "World light"). It is added in the
composite, before the curve, and the water between takes its share of it. Every mark, ring and lamp
is drawn after it, so none is bent or covered (limit 6). Unheard water does not hide it, since a
hazard announces itself ([ui-ux.md](ui-ux.md) §4.5): the floor there is drained, and takes at
least half as much of it as a floor that is heard.

**Nothing in it goes one way.** The rings of sound go out on every side at once, and the rest
keeps to its place, so it states no current ([map-visuals.md](map-visuals.md) §8).

**Its red is the rim, and the ring that closes on it as it gathers.** The tint and the rings
inside it have gone, by the same pick. An eruption keeps its own.

**No second holds more than two of its white flashes**, and no more than three with those of
every other storm in the frame and every own blast ([ui-ux.md](ui-ux.md) §11). Those are its great
strikes. One that would be the fourth keeps its bolt and its ring, and lights nothing else.

**What does not ask that limit is never wide enough in the picture to count.** From near the floor
it would be, so it is drawn no larger on the page than it is from home in a window 760 px high,
which is 0.9 px to a metre. A small bolt's light covers no more of the page from nearer than it does
from there. A ring's wave is no longer, and its bend and its light shrink with it. No bolt is
thicker, but for a great strike that may flash, which is held at 2 px to a metre. So the nearer the
eye and the higher the window, the finer the storm is drawn: in one of 1080 px, a small bolt from
home lights half as much of the picture, and a ring's wave is 15 m long and not 22. A strike is one
flash: it is there at once, and only ever less after.

Reduced motion holds the storm at one moment of its own. The charge and the bank come up as it
gathers and go as it dies, and nothing strikes, runs, boils, hangs or shakes.

#### Snow in a beam

*Accepted on 17 December 2026, by the owner, on the named GPU's frames of a beam across
the vent stand's plume, beside the same hull silent
([#1855](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1855);
[issue-2175](screenshots/issue-2175/README.md); the build's
[issue-1855](screenshots/issue-1855/README.md)). Its numbers are SPEC: the table at this
section's foot and `HIGH_GRAPHICS.MOTES` say the same, and
`packages/frontend/test/highSpec.test.ts` holds the two together. Three calls were taken
in the open with the first frames: which snow a beam lights, how bright a mote may
stand, and how a beam is put across the vent stand's plume. **The owner kept all three**
in session on 20 November 2026, on the software rasteriser's frames, and accepted the
look on the named GPU's. The readings not taken stay written under each.*

The target frame's searchlight cones are full of lit particles
([issue-1799](screenshots/issue-1799/README.md)). A beam lit the ground, the cladding,
the crater's bodies and a chimney's smoke, and scattered in the water as a smooth cone
([An own hull's searchlight](#an-own-hulls-searchlight)). The marine snow took none of
it. The snow inside an own hull's beam shows by the beam's light.

- **A beam shows a finer snow than the water draws.** Three readings were written.
  **The flakes the water already draws** ([Reading the Water](#reading-the-water)) are
  the issue's own words, and there are too few of them. At the Close camera the cloud
  that reaches the Corvette stands 7,000 flakes in a slab 500 m square, 42 in a million
  cubic metres, and that hull's cone holds a fifth of a million cubic metres down to its
  pool: nine flakes. **A brighter cone and no particulate** is cheaper, and is the haze
  the cone already is. **A finer snow, which a beam is bright enough to show and the
  Lid's glow is not**, is taken: 2,604 motes in a million cubic metres, about 560 in that
  cone. The flakes stay as they are, on the canvas and in the water's
  one blue, and take no beam.
- **The snow is the world's, and holds still.** It is one lattice, fixed in the world:
  36,000 motes in a cell 240 m on a side, repeated. A beam draws the copy of each mote
  nearest a point 86 m down its axis. So a beam that turns, or a hull under way, sweeps
  over motes that stay where they are, which is the parallax that makes the flakes read
  as a medium. Every beam reads the one lattice, so a mote in two cones is one mote and
  takes both lights.
- **It ends before the beam does.** A mote is whole within 96 m of that point and gone by
  120 m, half a cell, so none is lit where the lattice wraps. Lit snow reaches about
  180 m from the lamp, where the beam's own window closes at 520 m: at rest a beam meets
  the ground 130 m out, and past 200 m it gives a mote under a twentieth of what it gives
  at the lamp.
- **It sinks, and only sinks**, at the flakes' own rate, 1.3 m a second, and reduced
  motion holds it. A drift would state a current
  ([Reading the Water](#reading-the-water)).
- **The only light on it is an own hull's** (limit 2), in the navy's glow (limit 3). A
  mote reads the beams' own uniforms, so the ground and a hull shadow it as they shadow
  the cone, and a contact lights none. The coarsest mote sends on 7% of the beam's light
  at its centre, and the finest two fifths of that.
- **Its strength is the beam's, and so the lamp halo's** (limit 5). A hull through
  SIG 15 throws no beam and shows no mote, and Silent Running holds a hull under that.
  Two readings were written of what the limit asks beyond that. **No mote brighter on
  the screen than the lamp that lights it** caps a mote near the lamp, where the beam is
  strongest, and leaves the cone dimmest at its source. **A mote as bright as the beam
  makes it** is taken, as the pool and the cone are: the brightest mote at Close reads
  221 of 255 where #1837's frame reads the Corvette's lamp at 165, and step 2's accepted
  frames read 227 under way. If the owner's glance wants it down, `MOTES.ALBEDO` is what
  turns.
- **A mote is small, and a far cone fades.** A mote is 0.5 to 1.4 m across and most are
  fine. One that would draw under 1.5 pixels is drawn at 1.5 with its light cut by the
  area it gained, so from Home a cone is a fine dust and not a cloud of full pixels.
- **A near mote fades, and does not swell**
  ([#1989](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1989);
  [issue-1989](screenshots/issue-1989/README.md)). With a floor
  and no ceiling, a cone that passed close over the eye drew its snow as discs tens of
  pixels across, at the beam's whole light
  ([issue-1845](screenshots/issue-1845/README.md#the-manta-in-a-mast-beam)). Three
  readings were written. **A fade by distance to the eye inside a few metres** misses
  the fault: on a 1080-line view a coarse mote is 104 pixels across at 20 m and 21 at
  100 m. **Leave it**, as a lens sees snow out of focus, is the blur limit 7 keeps off
  the playfield. **A ceiling, the floor's mirror**, is taken: no mote draws wider than
  6 pixels, and one that would is drawn at 6 with its light cut by the area it was not
  given. So the nearer such a mote, the fainter. The ceiling is read on the depth down
  the view, and on a 1,080-line view the coarsest mote reaches it 346 m down. At the
  target's cameras only the first metres of the Harvester's mast cone at Close stand
  nearer, from its lamp about 336 m down, and a mote there keeps 0.94 of its light or
  more. The Corvette's cone there stands 408 m down, and Home's cones over 800 m.
- **No mark is touched** (limit 6). The snow is drawn in the world pass, under every
  mark, and a ring over a cone stands bare as it did. Whether the Corvette's ring still
  reads over its own cone in under a second is the owner's glance, on the named GPU
  (gate 7).
- **A beam across the plume is staged, not placed.** #1837's frames show no beam on the
  stand's smoke, and the issue asks for one. Two readings were written. **Move the stand,
  or a hull's start, until the opening frame holds one** reopens the slot #1837 chose
  against two rings ([The vents at work](#the-vents-at-work)). **Stage it in the
  capture** is taken: the Corvette is turned on the stand by one order, and the fixture
  does not move. At the fleet's 300 m a beam looks down at 26 degrees and lights the
  columns' mouths alone, in the stand's own glare. The order is to 150 m, where the
  beam's axis meets the nearer column 67 m over the ground and the farther 45 m over it,
  on mouths 35 m up.

`packages/frontend/test/beamMotes.test.ts` holds the lattice still under a beam that
moves, the fade inside the cell, the sink, the count and a mote's floor and ceiling, and
`packages/frontend/test/rendererMarkers.test.ts` counts the snow's one draw with a
loud hull and none on Silent Running.

| What | Constant | Value |
| --- | --- | --- |
| Motes in a cell of the lattice, which is what one beam draws | `MOTES.COUNT` | 36000 |
| A cell's side, metres | `MOTES.CELL_M` | 240 |
| How far down a beam's axis the cell it draws is centred, metres | `MOTES.AHEAD_M` | 86 |
| Distance from that centre a mote is whole within, and gone by, metres | `MOTES.FADE_M` | 96, 120 |
| A mote's width, the finest and the coarsest, metres | `MOTES.SIZE_M` | 0.5, 1.4 |
| The narrowest a mote is drawn, pixels | `MOTES.MIN_PX` | 1.5 |
| The widest a mote is drawn, pixels | `MOTES.MAX_PX` | 6 |
| Share of the beam's light the coarsest mote sends to the eye | `MOTES.ALBEDO` | 0.07 |
| What the finest mote sends, as a share of the coarsest's | `MOTES.FINE_SHARE` | 0.4 |

#### The crater from above

*Accepted on 17 December 2026, by the owner, on the named GPU's frames of the crater at
Survey and Home
([#1891](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1891);
[issue-2175](screenshots/issue-2175/README.md); the build's
[issue-1891](screenshots/issue-1891/README.md)). Its numbers are SPEC: the table at this
section's foot and `HIGH_GRAPHICS.CRATER` say the same, and
`packages/frontend/test/highSpec.test.ts` holds the two together. **The owner took three
calls.** Two were in session on 22 November 2026, on a
software rasteriser's frames of four prototypes: what the step builds, and that the
survey ink takes the water. The third, on 29 November 2026, brings the walls' shade in
with the column's knee
([#1950](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1950)). None was the
look's acceptance, which came on the named GPU's frames. The readings not taken stay
written under each.*

From the survey dolly the free-water crater read as built: flat panels with dark
outlines, a black hole in the middle, on a square tile
([free-water-slice.md](free-water-slice.md) §9, "Crater walls"). One cause produces all
three. **At that dolly the light and the water did not work at the crater's scale.** The
water's reach follows the dolly ([Reading the Water](#reading-the-water)) and stands at
32 km from 10 km out, so every floor keeps 0.91 of its light whatever lies over it. The
light is shaded a pixel at a time: by the slope under the pixel and by ground within
45 m of it. So a wall 900 m tall reaches the frame only as its 80 m scarp, a dark band of
one width round every floor. The pocket's trench floor, with no water drawn over its
2,400 m, read 1.0 of 255 beside open water at 7.0. And nothing hides where the ground
stops. Home and Close do not show the fault: there the eye's own swim is the medium.

Four things were written against that cause, and the owner took the second.

- **Water over each floor, and shade under each wall.** No ground moves. Taken, with the next.
- **Those, then ground past the map's edge,** falling away into the deep. Taken.
- **Water alone.** It mends the hole and leaves the outlines. The option taken leaves
  them too. The water takes light by depth and the shade by the walls round a point, on
  a band as on the floor beside it, and neither answers the slope's own shade that draws
  the band.
- **Reshape the ground:** slopes sized by their drop, or a re-cut literal. It moves the
  simulation's ground, so it is no step of a look's.

Built, in the free-water study alone:

- **The water over a floor takes its light.** Past the dolly where the eye has left the
  water, a fragment of the world pass loses light to the column over it as well as to the
  swim from the eye, and the composite gives the water that share back at the floor's
  depth, in its biome's hue. The rim's 600 m keeps 0.92 of its light, the bowl's 1,500 m
  0.60 and the pocket's 2,400 m 0.27. The pocket then reads 7.0 of 255, as deep water
  does. Depth is luminance, in the medium as on the ground. The term comes in between
  2,000 m and 5,000 m of dolly, so it takes nothing at Close, Home and gate 6's low
  camera, at 420 m, 1,200 m and 1,600 m. The sources' volumes and the searchlights'
  cones do not take it. The crater's kelp stands no deeper than 620 m and its vent stand
  is on the rim, where the column takes 0.08 at most.
- **A wall hides the Lid's glow from the floor under it.** The Lid's glow is light from
  the whole water above (limit 1), so a point under a wall takes less of it than a point
  on open ground, by more the taller the wall and the nearer it stands. The lit ground
  reads that off its own drawn heights, at their true scale, along 16 bearings out to
  800 m, and takes 0.6 of what they find hidden. At the whole of it the bowl's ring drew
  as dark as the pocket beside it. It shades the glow alone: a pool and a beam are light
  from beside the ground. Two readings of where it shows were written. **In the ground's
  bake, at every camera** keeps it the ground's own light, which does not come and go
  with the zoom. It was built first, and against `main` it moved Home 2.2% of its pixels
  by more than 2 of 255, Close 0.8%, and gate 6's low camera, which looks across the
  bowl's floor, 8.1%: three cameras whose frames were accepted. **Brought in with the
  column's knee** is the owner's call: the shade is still baked at every camera, and one
  uniform takes none of it at or under 2,000 m of dolly and the whole of it from 5,000 m,
  eased between as the column is. Those three cameras then draw as they drew before the
  shade, and the walls' shade stands up as the camera pulls out. The player's water
  setting does not take it: the shade is light the walls hide, not water.
- **The survey ink takes the same water.** The lit world changes nothing on the tactical layer,
  and [map-visuals.md](map-visuals.md) §4, rule 6, has the ink fade into the water like
  the ground it lies on. With water over the deep floors the two disagree. Two readings
  were written. **The ink stays as it was** keeps the layer's law whole, and
  redraws every edge at full strength over ground the water has taken. **The ink fades
  by the column over its ground** is the owner's call: rule 6 holds. An ink
  stroke only loses strength by it, so rung 4 stays under rung 5 wherever it stood. Over
  the pocket a stroke keeps 0.27 of its strength from the survey dolly, and under the
  knee's 2,000 m of dolly it loses nothing.

- **The ground runs on past the map's edge.** A mission drawn alone ends in the skirt,
  a wall under the map's rectangle, and from above that is a square tile. The study's
  ground is now drawn 2,000 m past its edge, as one more draw of the world pass and
  15,904 triangles, with 224 more in the skirt. It is the edge's own ground and nothing else: past the edge the
  cells are the edge's, held, so the rim runs out as rim and the exit pool as the pool's
  channel, and the relief is the field the map's ground reads, so it crosses the edge
  with no seam. It falls from the edge's depth to the map's 3,000 m floor at the reach,
  level at both ends. There the column leaves 0.13 of its light and the rest is the
  water's, so it ends near the colour the open water already is. The relief stands whole
  for 250 m and has eased out by 1,000 m. Its silt is the edge's, carried on: the owner
  called on 24 November 2026 for it
  ([#1904](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1904);
  [issue-1904](screenshots/issue-1904/README.md)). The map's silt detail
  ([Silt detail and seated stones — SPEC](#silt-detail-and-seated-stones--spec)) is laid
  on the outer ground as relief, as on the lit ground, and a point past the edge reads
  the strengths of the edge cell nearest it, as its fill does. Its dunes run on with the
  same current, and it fades with the pixel's size as the map's does. It is per-fragment
  work on one more draw. Its timing run was #1637's of 3 December 2026 on the named GPU:
  at most 3.99 ms queued ([issue-1637](screenshots/issue-1637/gpu/README.md)). Its lit bake is 1,024 px a side at the
  map's own 7.8125 m a pixel, 11.2 MB with its mips. Its veil starts from the edge's and
  drains to the veil's floor across the fall
  ([#1949](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1949);
  [issue-1949](screenshots/issue-1949/README.md)). Four readings were written. **The
  edge's copy, held**, as first built, brightened and drained with a heard rim out to
  the reach, so ground with no cell under it read as heard water. **The floor
  throughout** reads nothing as heard, but a heard rim meets drained ground on the map's
  square line. **Drained over 500 m** was built first: nothing past 500 m read as heard,
  but from about 400 m to 1,000 m out the ground stood 2 to 3 under the open water,
  luma 4 to 5 of 255 at Survey against the water's 7, the shape a flat floor drew round
  a placed exterior ([world-map.md](world-map.md) §7.8). **Drained across the fall** is
  taken, as a placed exterior drains along its fade (§7.4): on the edge it is the edge's
  shade, so there is no seam, half drained 1,000 m out, and wholly the floor by the
  2,000 m reach. Nothing out there can be heard (§7.1). The drain alone still left the
  ground under the open water at Survey: 6 of 255 against the water's 7 out to the reach,
  west and east, and 5 north of the map. The veil drains the ground before the water
  takes it, and the column leaves 0.13 of that drained ground's light at the reach.
  **It lands on the water as it falls**
  ([#2017](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2017);
  [issue-2017](screenshots/issue-2017/README.md)): after the fog its light and its alpha
  both scale by what is left of it, so the composite reads the ground mixed toward the
  water it stands in, on the fall's own ease, and by the reach it is that water whole.
  That is the water at the ground's own depth, not the backdrop along the ray a placed
  exterior mixes to (§7.4). The backdrop was the other reading: exact at any pitch, at
  more per-fragment work. On the software rasteriser's Survey frame the ground now falls
  from the rim, 11 east to 19 west, to the water's 7 and never stands under it, 1 to 3
  over `main` between. **Leaving the step**, one luma at Survey on ground nobody hears,
  was a third. The step adds one varying and one multiply a fragment on a draw that
  already stood, and its timing run was the silt's, at #1637 on 3 December 2026. The
  skirt hangs from its far boundary. Nothing is asked of it by the
  simulation: no cell lies under it, and a click on it is clamped onto the map as before.
  Two readings of the chart out there were written. **The chart ends at the rim** is
  taken: the survey draws no ink on it, a ring or a course still stops on the rim
  ([map-visuals.md](map-visuals.md) §5), and the rim line stays where it was. The rim is
  where the heard water ends, and a ring laid past it would draw heard water the
  simulation does not have. **Marks land on it, as on a placed mission's exterior**
  (#1556) would run the chart on with the ground, over ground with no cells. Every shipped map
  drawn alone keeps the skirt at the edge.

Built, in the campaign's missions:

- **A placed mission stands in lit ground.** A campaign mission is a rectangle of the
  Rift with the region's own ground round it, and until
  [#2369](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2369) all but two of
  the campaign's twenty maps went unlit for want of it. The ring is lit as the mission is, from
  a bake of its own at 16 pixels a cell. Its silt and its cracks are its own cells', on the
  mission's one pattern, so a vein's cracks end at the vein out there too. It gives way to the water behind it by the border's curve
  ([world-map.md](world-map.md) §7.4). It is one draw. The composite
  reads the same rectangle, so past the border a pixel's water eases from the ground's
  depth to the ray's, and no edge of the ring is left on the far water.
- **Sorrowgate's court is lit by its arch's lamps.** *Accepted 27 December 2026
  ([#2378](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2378)).* The prologue was
  unlit until then, for its masonry and its arch were drawn for that. The masonry lies on
  the lit ground now, with silt relief round the paving and none on it, and the arch stands in
  the world pass with its four lamps among the world's own sources
  ([sorrowgate-arch-study.md](sorrowgate-arch-study.md#12-in-the-lit-world)).
- **That arch falls apart when its ground turns to rock.** *Accepted by the owner on
  28 December 2026, on the named GPU's frames
  ([#2435](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2435)).* Its own
  stones come down in 4 s, the crown first, and the new rock is drawn coming up behind them
  ([The fall of the stones](sorrowgate-arch-study.md#the-fall-of-the-stones)).
- **The fall of that arch raises dust that can be seen.** *Accepted by the owner on
  28 December 2026, on the named GPU's frames
  ([#2429](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2429)).* It hangs for a
  moment where the arch stood, then rolls out over the flight. It is lit matter, as a
  chimney's breath is
  ([The dust of the fall](sorrowgate-arch-study.md#the-dust-of-the-fall)).

Not built: the scarp bands and the roofed cut's ruled sides
([free-water-slice.md](free-water-slice.md) §9). **The
scarp bands survive** ([#1948](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1948)).
On the software rasteriser's Survey frame and `main`'s beside it
([issue-1891](screenshots/issue-1891/README.md)), `tools/render-stack/framediff.mjs`
reads them in luma of 255. Down x 860 across the exit pool's north edge
(`--profile=860,680,860,712`), the band reads 2 to 3 between the west ring's 9 and the
pool's 12, where `main` read 1 to 2. Along y 600 across the west wall
(`--profile=780,600,820,600`), it dips to 5 to 6 between the rim's 20 and the bowl's
10, where `main` dipped to 3 between 20 and 14. So a band keeps `main`'s contrast against
the rim and the pool's floor. Against the bowl its step about halves: the shade darkens
the wall's foot, and the water lifts the band. The pocket's edge lost its step
(`--profile=870,600,960,600`): `main` fell from 5 to 0 and 1 there, and the edge now
eases from 8 to 6 and 7.

`packages/frontend/test/water.test.ts` holds the column to its knee and to the three
floors, `packages/frontend/test/lidShade.test.ts` holds the shade's order under a taller
and a nearer wall and its knee, which the three accepted cameras sit under, `packages/frontend/test/surveyInk.test.ts` holds the ink's fade to
taking strength away and never adding it, and
`packages/frontend/test/outerGround.test.ts` holds the outer ground to the map's own on
the edge, to its fall, and to its triangles.

| What | Constant | Value |
| --- | --- | --- |
| Depth of water that leaves 1/e of a floor's light, metres | `CRATER.COLUMN_REACH_M` | 2100 |
| Dolly the column comes in over: none at the first, whole from the second, metres | `CRATER.COLUMN_KNEE_M` | 2000, 5000 |
| How far round a point a wall is looked for, metres | `CRATER.SHADE_REACH_M` | 800 |
| Bearings it is looked for along | `CRATER.SHADE_RAYS` | 16 |
| Share taken of the glow the walls hide | `CRATER.SHADE` | 0.6 |
| How far past the edge the ground is drawn, and falls to the map's floor by, metres | `CRATER.OUTER.REACH_M` | 2000 |
| Distance past the edge the relief stands whole to, and has eased out by, metres | `CRATER.OUTER.RELIEF_M` | 250, 1000 |
| Distances past the edge the outer mesh has vertices at, metres | `CRATER.OUTER.RINGS_M` | 62.5, 125, 187.5, 250, 312.5, 375, 437.5, 500, 625, 750, 1000, 1250, 1500, 2000 |
| Side of the outer ground's lit bake, pixels | `CRATER.OUTER.BAKE_PX` | 1024 |

#### Long ridges and cracked basalt

*Accepted on 23 December 2026, by the owner, on the named GPU's frames
([#2247](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2247);
[issue-2247](screenshots/issue-2247/README.md#the-frames)). Its numbers are SPEC: the table
below and `HIGH_GRAPHICS.RIDGE` and `HIGH_GRAPHICS.CRACK` (`packages/shared/src/constants.ts`)
say the same thing, and `packages/frontend/test/highSpec.test.ts` holds them together.*

*On 22 December 2026
([#2227](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2227)) the owner compared the seabed painted behind the
[HUD directions](concept-art/hud-materials/README.md) with the game's and picked two things
from it, its cracks and its ridges ([issue-2227](screenshots/issue-2227/README.md)). On
23 December, on the first build's frames, the owner sent the ridges back, "a mixture of both
designs might be appealing", and asked for fainter cracks. A reef's square blocks, which the
calmer silt shows a little more, stay. The second build was accepted the same day.*

The lit silt was first the painted layer's dunes taken as hollows
([Silt detail](#silt-detail-and-seated-stones--spec)): a trough every 110 m on every silt floor,
with scours blotched across them. Lit, they read as stripes. The painted seabed is calm
between a few long ridges, and its vent field is a floor of broken plates. So the
relief has a shape of its own.

- **A ridge is a crest with a little shade under it.** Its lee is short, so the dark starts at
  a line, and it is down to half some 20 m up the next slope. It takes 0.75 of a dune's
  depth. The crests stand 300 m apart on average, and wander.
- **Most ridges are long, and each ends on its own.** It fades in and out by a field drawn
  out along it, so its neighbours seldom end where it does. On the three maps the middle
  ridge runs 1.3 to 1.5 km at half its strength or more, where the middle dune's crest ran
  0.9 to 1.0.
- **The ridges keep the current.** They are arcs about the map's own source, as the dunes are
  ([#1560](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1560)), and each biome's
  dune strength is its ridges', so open water still carries the most. They wander no more for
  their spacing than the dunes do, so no crest bends back into a ring.
- **Between them lie the old dunes**, at 0.45 of their depth: the mixture the owner asked
  for. They keep their own 110 m, how far they wander and the patches that fade them. Both
  waves wander on one field, so a dune runs within a few degrees of the ridge beside it, but
  110 m does not go evenly into 300, so the dunes fall at a different place between each two
  ridges. The ridge is the darker of the two and the only hard line. Where they meet it takes
  its share first, so no trough of the two together is as deep as a dune's was.
- **The silt between is quiet.** It keeps a quarter of its scours, and its ripples settle in
  the ridges' troughs. Rock, which has little else to show, keeps its scours whole.
- **A Thermal Vein's floor is cracked basalt**, as [environments.md](environments.md) asks.
  Its plates are about 95 m across, a little over a Corvette's length. Each crack has a
  width of its own, from under 2 m to 14, most of them fine, and a wide one narrows where it
  meets another.
- **A crack is a hollow**, so it only takes light away, and it is half as deep as it was first
  built. Between the vents it is a faint line, and in a vent's pool a dim seam on lit stone.
  environments.md calls the cracks magma-lit: the light they stand in is the vents'. The
  painting's cracks are dark as well, and one with a glow of its own is not built. The embers
  that [style-neon-noir.md](style-neon-noir.md#world-light--the-terrain-carve-outs) sets in the
  cracked ground keep the places they had, on plate and crack alike.
- **The basalt breaks up into the silt.** Its cracks end one by one across the biome's edge,
  within half a cell either side of it, so no authored square prints.
- **It is texture, not information.** It reads a cell's biome, which is public, and nothing
  reads it. [hazards.md](hazards.md) has rock cracks widen before an eruption: these never
  move, and the warning stays the telegraph's.
- **It keeps the silt detail's cap.** Every ground's hollows and grain sum to no more than
  0.40, and nothing lifts. The sum is held there where two grounds blend as well, since a
  crack stands whole on basalt the silt still half covers.
- **It can still stand darker than a cliff.** The 0.40 keeps texture under an authored face
  in paint, and the lit ground is not paint. There the face of a 1,900 m cliff keeps
  0.35 of its light before the cliff's own shadow, and the trough of an accepted dune on open
  water kept 0.17, clear of any scour. A ridge there keeps 0.27, 0.22 where a dune's trough
  meets it, and a dune between the ridges 0.45. A crack keeps 0.43, and 0.33 where it runs
  through a scour, which is what the vent floor's darkest scour alone once kept. The owner
  accepted both on the frames.

Three ways to mix the two were drawn on the named GPU. **Dunes on the ridges' own wave, three
to a ridge**, drawn at 0.35, look much like the ones taken at Home, but two stand at the same
places between every pair of ridges, and they are not the dunes the owner had. **Dunes at a
quarter of their depth** can hardly be told from bare silt there. **The old dunes at 0.45, on
their own wave**, is taken: at Home they read, and a ridge still stands out of them.

Three ways to end a ridge were written. The painting's run most of its width, and the first
build's ran 600 m. **The patches that fade the dunes, let in sooner**, cost nothing more, but
every crest breaks where it crosses one, so a hole shows through the pattern. **A field of its
own for each ridge** is taken: it costs one read more, and neighbours seldom end together.
**Short runs, as first built**, leave the open plain in scattered dashes.

Two ways to find a crack were written. **A tile of cracks baked once** costs one read a
fragment, and at 2 m a pixel a 512-pixel tile brings the same plates round every kilometre.
**The plates nearest each fragment** is taken: it reads nine points of the noise lattice the
silt already holds, on basalt alone, and does not repeat inside 12 km. A plate's middle
strays by 0.55 of its cell and no more, which keeps both plates beside a crack among those
nine.

It adds no pass, no draw call and no triangle: one byte a cell, and two reads a fragment, with
those nine more on basalt. On the named GPU it adds at most 0.04 ms of queued GPU time at
Home and over silt and 0.29 ms over a vent field, and the dearest camera reads 2.80 ms
against gate 6's 8 ([issue-2227](screenshots/issue-2227/README.md#gate-6)). The dunes between
the ridges read nothing new, and add 0.03 ms at most
([issue-2247](screenshots/issue-2247/README.md#gate-6)).

| What | Constant | Value |
| --- | --- | --- |
| Distance between ridges, metres | `RIDGE.SPACING_M` | 300 |
| The lee's share of it | `RIDGE.LEE` | 0.1 |
| How far a crest wanders, in ridges: over the meander's 420 m, and over 130 m | `RIDGE.MEANDER` | 0.5, 0.06 |
| How far along a ridge its own field takes to change, metres | `RIDGE.RUN_M` | 900 |
| Where on that field a ridge starts, and stands whole | `RIDGE.FADE` | 0.3, 0.5 |
| A ridge's depth, as a share of a dune's | `RIDGE.DEPTH` | 0.75 |
| How fast its shade dies away from the foot of the lee, as a power | `RIDGE.LIP` | 40 |
| Share of the shade that lies wide of that | `RIDGE.SKIRT` | 0.06 |
| Share of their depth that the dunes between ridges keep | `RIDGE.DUNES` | 0.45 |
| Share of their scours that silt and basalt keep | `RIDGE.SCOUR` | 0.25 |
| A plate's width, metres | `CRACK.PLATE_M` | 95 |
| How far a plate's middle strays, of its cell | `CRACK.JITTER` | 0.55 |
| How far a crack's line strays, in plates: over some 40 m, and some 17 | `CRACK.BEND` | 0.1, 0.15 |
| Half a crack's width, the finest and the widest, metres | `CRACK.HALF_M` | 0.8, 7 |
| How near another crack comes before their widths draw together, in plates | `CRACK.MEET` | 0.3 |
| A crack's strength as a hollow | `CRACK.DEPTH` | 0.1 |
| The same of the shade beside it | `CRACK.EDGE` | 0.02 |
| How far off that shade is gone, metres | `CRACK.EDGE_M` | 24 |

`packages/frontend/test/seabedDetail.test.ts` holds the relief to that 0.40, to lifting
nothing and to the map's current. It holds the middle ridge to running longer than the middle
dune ran, and every ridge to standing no deeper than a dune did. It holds the nine reads to
finding every crack a wider search would, and a
crack to no jump in its width.

#### Ribs on a worn wall

*Accepted by the owner on 28 December 2026
([#2424](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2424)), on the named GPU's
frames of [issue-2424](screenshots/issue-2424/gpu/README.md), so this section is SPEC. The Kelp
Labyrinth's walls took worn outlines in
[#2417](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2417), and from a corridor each
smooth face still read as a curtain. The ribs were accepted on that map. The Ventfront Divide wears
them too, accepted later that day ([#2449](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2449)).*

- **A face is broad buttresses parted by narrow cracks.** They run down it, unevenly, some 90 m
  apart on average, and they lean, fork and close as they climb. Finer seams cross the
  buttresses, and fade with distance before they could shimmer.
- **None of the silt's relief lies on it.** The silt's ridges, dunes, ripples and scours end at the
  wall's foot, and the rock above is bare. They are laid on the plan, so they ran up a face as
  ruled stripes and wide bands. The silt's grain stays: it is colour and not relief.
- **A crack only takes light away.** The stone between the cracks takes the light bare rock takes,
  from the Lid and from a reef's pool, and a crack loses most of it. So the light still climbs
  whole faces, and nothing lifts, as on the silt. A whole face keeps about 0.80 of bare rock's
  light, near or too far off to show its cracks. That is about what the silt left it, so a wall is
  as bright as #2417 left it wherever the silt was drawn. From the whole map the silt had faded
  out, and there a wall stands a tenth to a sixth darker in light than it did, about 1 of 255 as
  displayed.
- **A searchlight finds the cracks' sides**, as it finds a dune's lit face and its lee. It gets
  back about three quarters of what bare rock would give it.
- **It is a wall's, and not a reef's blocks'.** Only ground that is itself a scarp is ribbed, the
  coral's own scarps among it. A reef's square blocks are steep in their relief and not in the
  ground, and off a scarp they stay as they were
  ([#2227](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2227)).
- **It is texture, not information.** It is drawn in the light on a face and not in the ground, so
  it adds no triangle, moves no edge, and lifts no hull. It says nothing that the wall's own edge
  does not.
- **No map draws them but those `ERODED_MAPS` names**
  ([map-visuals.md](map-visuals.md) §4). The stone over a roofed passage stays smooth.

The owner made three calls on 27 December 2026, each from software frames. **Ribs** were taken over
ledges and over both. **The brightness the walls had** was taken over a dimmer build, which laid
the cracks over the silt and left each view 5 to 10 % darker. **Bare rock** was taken over the
silt's stripes. That brightness was first held by lighting the stone between the cracks 1.24 times
over. With the silt gone, rock at its own light has it, to within 3 %, and the lift came out.

The numbers are `WALL_RIBS` in `packages/frontend/src/game/wallRibs.ts`, and
`packages/frontend/test/wallRibs.test.ts` holds this table to them:

| What | Constant | Value |
| --- | --- | --- |
| The noise's cell along a face, about half of how far apart two cracks stand, metres | `WALL_RIBS.WIDTH_M` | 46 |
| How many times longer than wide a buttress is | `WALL_RIBS.CLIMB` | 22 |
| How far a crack leans off the plumb, in cells | `WALL_RIBS.LEAN` | 0.16 |
| The noise's cell for that lean, metres | `WALL_RIBS.LEAN_M` | 52 |
| How narrow a crack is; more is narrower | `WALL_RIBS.CRACK_SHARP` | 3.4 |
| How narrow a seam is | `WALL_RIBS.SEAM_SHARP` | 3.8 |
| How much finer the seams run than the cracks, along the face and down it | `WALL_RIBS.SEAM_FINER` | 2.4, 3.6 |
| How deep a crack is cut | `WALL_RIBS.CRACK` | 1.25 |
| How deep a seam is cut | `WALL_RIBS.SEAM` | 0.7 |
| How far the stone stands out of a cut of 1, which turns a beam at its sides, metres | `WALL_RIBS.STANDS_M` | 7 |
| The share of its light a cut of 1 takes | `WALL_RIBS.SHADE` | 0.57 |
| The least share of its light any crack keeps | `WALL_RIBS.LEAST` | 0.11 |
| Metres of face to a pixel over which the seams fade to their mean | `WALL_RIBS.SEAM_FADE_M` | 4.6, 18.4 |
| Metres of face to a pixel over which the cracks do | `WALL_RIBS.CRACK_FADE_M` | 14, 46 |
| How high the ground's normal stands, as the light reads it, where a slope starts to be a wall, and where it is one whole | `WALL_RIBS.STEEP` | 0.72, 0.42 |

#### A mark on the lit world

*Decided by the owner twice
([#1801](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1801)). On
11 November 2026 three readings of limit 6 were written. **The lit ground alone**, held
by a ceiling on the ground's light, was built first: it left light in the water unbound.
**Everything the world layer draws under a mark** brought the scatter and the bloom down
with it. **Marks carry their own ground** was taken: a plate under each mark, which held
the world layer there to what Low could draw. On 19 November 2026, on the named GPU's
frames of the garden and the survey with the plates and without, the owner took
**bare**: the plates went, with their pass and their tests.*

A mark is drawn in the tactical pass, as it was over the unlit world, and nothing under it is
changed for it. What that leaves standing, and what it does not:

- **Over ground the Lid alone lights, the ladder holds.** Its comparisons for rungs 4 to
  7 hold over grey ground up to 11.8% encoded luminance in tritanopia, 17.3% in
  deuteranopia and protanopia, and 18.8% in the standard palette
  ([map-visuals.md](map-visuals.md) §5). The palest ground the ladder weighs is
  the palest biome fill lifted by the terrain cap, 11.6%, and the Lid's glow lights no
  ground paler than that. The ladder's comparisons are linear in the ground's luminance,
  and `packages/frontend/test/ladder.test.ts` holds them from black to that ground in
  all four palettes. `packages/frontend/test/litGround.test.ts` holds the glow under it.
- **Over a pool, a volume or the bloom, nothing holds it by construction.** Past 11.8%
  the unselected ring falls under rung 5's floor in tritanopia; past the others, rung 7's
  quietest outline no longer lifts the ground. A pool that reads as light stands past
  those. So a mark over one is read on the frame, by gate 7's glance
  ([graphics-standards.md](graphics-standards.md)), in all four palettes, and a light a
  mark cannot be read over is turned down at its source.
- **Over shallow water a mark stands about where the ladder has it.** The depth ramp's water is
  paler than the palest ground above about 290 m, and in tritanopia rung 6 does not clear
  rung 5 over it above 270 m ([map-visuals.md](map-visuals.md) §10 records the
  shallowest stop). The lit water keeps the ramp's luminance and wears its biome's hue,
  and in the ladder's measure a greyer hue reads paler than the ramp's one blue at one luminance:
  by up to 1.7 of 255 at the surface, for the Abyssal Trench, the Coral Ruins and the
  Resonance Field. Whether that moves tritanopia's stop is read with the palettes, at
  promotion.
- **No lamp, halo or mark is touched.** The chain runs before the tactical pass, so the
  world's bloom spreads nothing of theirs, and gate 3 reads as it always has.

Gate 7's glance at an own hull's ring over its own searchlight's pool
([An own hull's searchlight](#an-own-hulls-searchlight)), the brightest light a mark
stands over, reads in the standard palette: the owner read it on 19 November 2026, on the
named GPU's frames. The other three palettes were drawn at the searchlight look's
promotion, a Cruiser's ring over its own pool in each
([issue-2175](screenshots/issue-2175/README.md#the-searchlight-looks-promotion-run)), and
the owner read it in all three on 21 December 2026.

## World Aesthetic

The first staged visual-reboot slice is specified in
[visual-reboot.md](visual-reboot.md): the Sorrowgate tutorial develops runtime surfaces
and the approved environment kit before commissioning replacement shapes. Its
mission-scoped profile keeps the palette, SIG and contact laws below; it does not change
the look of every mission that shares its map.

### Color Palette

- Deep blues, blacks — abyssal trenches
- Rust orange, iron grey — industrial mining zones
- Toxic green, algae teal — kelp forests and bio-tech factions
- Volcanic red, magma gold — geothermal vent regions
- Violet resonance — Hadron territory

Use gradients to show depth: dark → darker → pitch black → bioluminescent highlights.

### Lighting

- Hard rim lights on subs
- Soft volumetric fog in trenches
- Bioluminescent flora/fauna as natural light sources
- Flickering industrial lamps in bases

### Shared model lighting — Abyss Render Stack

*This section specifies the rig every model stands under, a match's and the campaign board's
chart's. [Two layers, two laws](#two-layers-two-laws) releases its bans on bloom, shadows and
passes, and the 95% floor in the lamp halo's "Darkness" line, for a match's world layer. The
halo itself is tactical.*

Sorrowgate is the blueprint for the game's graphics, not a permanently separate
lighting style. The first increment of [#974](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/974)
promotes its readability rig to every production match: cold ambient **0.75**,
oblique key **1.8**, cyan rim **1.6**, retaining the existing colours and directions.
Its Pelagia laminate and authored court surfaces remain mission-specific; sharing a
light rig does not make every navy Commune-built.

**Decision.** Keeping the old standard rig and improving only it would make the
tutorial a competing look. Instead, share the tutorial rig and add the same metal
reflections and highlight handling to both profiles. The approved
[hull portraits](#hull-portraits--the-roster-photographed) below and Sorrowgate's
retained-geometry slice supply the reference: transfer wet
surface definition and controlled highlights, not their offline shadows or bloom.
The emotion remains inhabited darkness: close views reveal construction, home views
separate hulls from ground, and survey views preserve sound and depth information.

**SPEC.** The world renderer uses ACES filmic tone mapping at exposure **1.0**.
One **128 × 64** linear-float equirectangular texture grades vertically from the
existing cold ambient colour overhead to the deepest water colour below; a PMREM
is generated once per mounted view, used at environment intensity **0.35**, and
disposed with that view. It reflects no entities, faction accents or hidden state.
It is not a background replacement, a sun, or a new emissive source.
Only lit surfaces take the curve: the hulls, structures and props, and the ordnance
bodies. Every unlit layer bypasses it and keeps its authored register: the water
backdrop and marine snow; the baked seabed with its route ink, map rim and skirt;
fallback sprites and depth marks; public life's stipple; embers; and ordnance lamps
with their trails and launch bubbles, own hulls' wakes, the spray of a hit on one, own harvesters' silt plumes and the cutter sparks under them, and the sediment haze over a resource field. The loudness ladder measures its rungs in encoded luminance
([map-visuals.md](map-visuals.md) §5), and the water, the routes, the rim and the stipple
stand on its rungs 1 and 5; the conn view places the skirt, which §5 does not name, on
rung 1. A trail wears its lamp's glow, which ACES would fade toward white. Each of these
layers sets three's `toneMapped` flag false, the shader layers included: a true flag
hands a shader the curve's function, which it can call without the chunk. The Pixi HUD and enemy
contacts remain outside this world-material operation. Live SIG still drives the
same input emission curve, and the curve applies to **surface light only**: a model's
emissive glow is added after tone mapping, at its own faction hue and approved strength,
held at white along that hue where the export rests past it (gate 3's lamp core).
ACES alone fades a saturated glow toward white (Ventfront close camera on a GTX 1070:
bright-pixel saturation 0.66 untone-mapped, 0.39 under ACES), which breaks palette discipline and
makes a loud hull lie about its colour. The canvas pass adds no bloom, shadows, camera effects
or geometry; the lamp halo below is the one full-screen pass after it, behind its own setting.

The asset list is the existing approved roster and prop kit, with no new downloads
or GLB edits. Evidence pairs the old and new standard-match and tutorial frames at
close, home, low-pitch and survey cameras with the HUD present, and includes quiet
and loud own-unit readings. The non-target control is the baked chart/overlay path,
not the tutorial: both production profiles intentionally receive the lighting.
Gate 6 counts steady-state work separately from the one-time PMREM bake; gates 3
and 8 still bind.

#### Lamp halo — SPEC

*Built for [#1001](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1001), and on
by default since the owner approved its frames on 4 October 2026*
([issue-1001](screenshots/issue-1001/README.md), "The frames against the SPEC"), its reading
on the named GPU inside [graphics-standards.md](graphics-standards.md) gate 6's line. The
Lamp halos toggle in Settings turns it off for a player, and a development switch drives
captures.

The lamp halo is the soft light a loud own lamp spreads into the water around it. It
carries one fact: how loud that hull or structure is now. It carries the part of that fact
gate 3's lamp core cannot show. A lamp held at white along its hue has no headroom left, so
a ping or a firing burst loses 66–83 % of a unit's lamp light to that white
([issue-1001](screenshots/issue-1001/README.md), "Halo readings"). The halo is where that
flare reads, up to SIG 80: past it the halo holds still ("The SIG gate" below), and the
collar alone reads how much louder.

It is a second reading of loudness, never the first. With the halo off, the lamp core and
the loudness collar ([ui-ux.md](ui-ux.md) §3.5) carry every loudness fact, so turning it off
withholds nothing. It is drawn only for the player's own force, from the live SIG the client
already holds. It is not "bloom", which in this world is a Commune word
([glossary.md](glossary.md)), and nothing in it thresholds the frame.

**Route.** The canvas pass is drawn exactly as the SPEC above describes: per-material ACES,
glow after the curve, the unlit layers, encoded blending and 4× MSAA. Then, inside the same
GPU-timer bracket, four steps run, and the halo draws nothing else:

1. **Depth copy.** One framebuffer blit copies the canvas depth, the depth bit only, into a
   DEPTH24_STENCIL8 depth texture the size of the drawing buffer. Asking for the stencil
   bit as well cost 5–7 ms on the named GPU. With the canvas stencil the composite needs
   present, the depth-only copy read 0.17 ms at 1440 × 900 and 0.27 ms at 2160 × 1350,
   against 0.15 and 0.29 ms without one: the same, within run-to-run spread
   ([issue-1001](screenshots/issue-1001/README.md), "What each route costs on its own").
2. **Source.** One instanced draw writes a splat for every lamp site into a half-float
   target the size of the drawing buffer, depth-tested against that copy.
3. **Spread.** The source is blurred over three levels, at 1/2, 1/4 and 1/8 of the drawing
   buffer.
4. **Composite.** One full-screen draw puts the result onto the canvas.

There is no EffectComposer, no OutputPass and no second camera: the splats project through
the conn camera, and the full-screen draws ignore its matrices (gate 8). A frame in which
no entity draws a splat runs none of the four steps. The chromatic
split runs after the composite, over the frame with its halo
([Atmosphere rides on top](#atmosphere-rides-on-top-in-screen-space)).

**What feeds it.** Only own hull and structure lamps whose model is showing feed the
source, one splat per lamp site: one connected bulb or strip of an emissive material, the
split `lampScreen.ts` already reads. Nothing else can write into the source, which excludes
ordnance lamps, sprite-fallback and still-loading hulls, construction sites, environment
props and every world light, fauna, contacts and the HUD. Because the source holds lamp
sites and nothing else, no brightness threshold is involved, and a reflected highlight has
no way in.

**Energy.** Each entity's halo is given one energy, set by its live SIG and nothing else:

```text
Q = Ā · w(SIG) · e^((min(SIG, 80) − 35) / 14) · drawScale²
```

w is the gate below. e^((SIG − 35)/14) is gate 3's E(SIG), normalised to 1 at SIG 35, and
taken no further than SIG 80 (the gate below says why).
drawScale is the far-zoom readability scale, so a halo grows with its drawn hull. Ā is
**20 m²** (TUNABLE, set from the reading below): a SIG-35 entity's halo carries the light of
20 square metres of lamp at full ink. Each site takes a share of Q in proportion to its
surface area times its material's resting luminance after the lamp core, so a model keeps
its light placement and its lamps' relative strengths, and its size and lit area never
change its total.

A source built from the lamps' displayed light would order the halo by lit area instead:
every lamp displays about the same luminance under the core, so at Ventfront's home camera
the SIG-25 Foundry would carry 91 times a SIG-64 Caisson's light. Under this law the ratio
between two entities is a function of their SIG alone: each Caisson (64) carries 7.9 times
the Bastion's (35), and 32 times the Foundry's (25).

**The SIG gate.** Each entity is weighted by its live SIG on the 5 Hz snapshot, the reading
that already swings its lamps: w = clamp((SIG − 15) / 20, 0, 1), nothing through SIG 15,
rising linearly to full at SIG 35. It is not eased between snapshots, because the lamp core
steps on the same 200 ms. An entity at weight 0 draws no splat, so gate 3's exclusion of
SIG 0–15 holds by construction, over every input. Above 35 the halo rides the curve up to
**SIG 80** and stops there, though `GLOW_FACTOR_MAX` stops the lamp itself at 6: a ping's
SIG 95 carries what SIG 80 does, 25 times a SIG-35 entity's energy, as does every SIG past
80: a Reciter's resting 90, a firing burst that crosses it. Uncapped, a ping
carried 73 times, and a pinging hull's halo reached its own collar
([issue-1001](screenshots/issue-1001/README.md), "The collar at a ping"). A hull whose live SIG
stays at 15 or under, as a Light Scout's does idling (6) and cruising (12), gains a halo only
while something lifts it past 15: a ping, a firing burst, a dive. An entity whose
whole energy, gathered at one pixel, would stay under the toe below also draws no splat.

**Splats.** A site's box is treated as a Gaussian, σ = half-extent ÷ √3 on each axis,
projected through the conn camera into a screen ellipse with a floor of 0.6 drawing-buffer
pixels, truncated at 3σ and renormalised. A splat therefore carries exactly its share of
the energy at any size: a lamp a quarter of a pixel across keeps its whole light and never
flickers with its sub-pixel phase, where a rasterised lamp would. Every Sorrowgate site is
under 1.1 px.

**Occlusion.** A splat sits at its site's nearest point along the view ray, less
**2 m × drawScale**, so a lamp never occludes itself; that bias stays above two steps of the
copied depth even at the survey dolly. The splat is drawn less-or-equal against the copied
canvas depth, without depth writes, so terrain, props, structures and other hulls hide a
halo where they hide its lamp. The copy matches a single-sampled depth in all but about 1 %
of pixels, the 4× edges.

**Fog.** Each splat is multiplied by τ^2.2, where τ = e^(−(fogDensity · d)²) is the lamp's
own FOG_EXP2 transmittance at its view depth d, at the density the water setting gives. The
lamp is faded in encoded space, after its sRGB encode; raised to 2.2, τ makes the encoded
halo fade by the same ratio, to within the sRGB curve's departure from a 2.2 power. The fade
is extinction only: the halo never mixes toward the water colour, and at Water density 0 it
does not fade at all. The halo is agent light dimming with its lamp, never the water
brightening ("Reading the Water").

**Spread.** Each level is a 2 × 2 box downsample of the level above (the source, for the
first), so a sub-pixel lamp keeps all its light, and then a separable Gaussian of σ = 1.69 ×
the pixel ratio in that level's texels, with taps one texel apart out to at least 2.3σ. At
ratio 1 that is the nine-tap kernel #1001 timed. The horizontal half reads the level above
at this level's texel centres, one of its texels apart, so the downsample takes no draw of
its own. Where the level above has twice this level's texels, each tap lands on the centre
of a 2 × 2 block and linear filtering gives the block's mean; along an odd count, such as
the 225 rows a 1440 × 900 frame's 1/4 level has, the taps drift up to a texel from the block
centres, as a downsample drawn at that size samples too. Only a tap past a level's edge
reads differently, clamped to the edge of the level above rather than its own. Each level blurs the one before it, so the
three widths are about **3.4, 7.6 and 15.6 CSS px** at any pixel ratio, summed in the
composite with weights **0.6, 0.3 and 0.1**. A halo's size is the chain's, not the lamp's,
so a louder hull's halo reaches further rather than only brighter.

**Strength.** In the composite, the field's brightest channel m becomes
C = K · (1 − e^(−(m − 0.004) / K)) above 0.004 and 0 below, and the colour is scaled along
its hue to match. The toe, 0.004 linear (5 % encoded), ends a halo rather than letting it
haze the water. The ceiling K is **0.25** linear, 54 % encoded, near the glow recipe's 35 %
halo, so overlapping halos and a ping never sum toward white. Both are TUNABLE and approved
on frames. Modelled at Ā = 20 m², as point sources at Ventfront's home camera at ratio 1,
and so upper bounds: SIG 25 peaks at 0.08 encoded and never passes 10 % luma; SIG 35 peaks at
0.22, past 10 % luma out to about 4.5 CSS px; a resting Caisson peaks at 0.48, out to 10 px;
a ping reaches the ceiling, out to about 15 px, with its faint edge at about 23 px.

**Composite.** The halo is added as light: screen-blended onto the canvas, in the encoded
space every transparent layer here blends in (out = halo + canvas × (1 − halo)). The
plating, its texture and the hull's outline stay visible under it, and no channel passes
white. Lamp pixels take none of it: while the halo is on, every own lamp material marks the
pixels it draws in the canvas's stencil, at no extra draw, and the composite skips them
sample by sample under 4× MSAA. A lamp therefore reads byte-identically with the halo on or
off, at any strength, and gate 3's lamp core is untouched. An opaque lamp draws after
everything else opaque on the canvas, so one that a plate, another hull or a rock hides
marks nothing, and what hides it takes the halo
([#2321](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2321)). The ground, the
props and a closed roof are the world pass's, and their depth is laid before any lamp draws. One
thing hides a lamp and blends, so it draws later still, and takes back the marks it covers:
the flat sprite a hull or a yard wears until its model loads, or
where its navy has none. The sprite's soft rim takes marks too, so a lamp seen through it
takes some of the halo. A roof turned to glass, and a sprite dimmed for silence or a building
site, show the lamp and leave its mark. The canvas always asks for a stencil buffer for this,
so the setting can turn the halo on and off mid-match, and nothing else draws into it.

**Colour.** Each splat takes its site material's emissive colour, the faction glow ink after
the palette recolour, normalised so its brightest channel is 1, so the hue holds in all four
palettes. Energy is carried separately, so loudness never leaks into hue. Every lamp's light
sums in one field before the one curve, so neighbouring halos merge into one layer and never
stack.

**Cap.** At most **1,024** sites are drawn. Sites are culled to the view first, and the
faintest on-screen energies drop first. Dropped light is lost, not redistributed.

**What it must show.** Read on the named GPU, with the halo on and off, at gate 6's
stations:

- **Loudness order.** At Ventfront's opening, each hull's on-minus-off light is ordered by
  live SIG: Caisson > Harvester (40, working), and nothing from the Light Scout. A structure
  spreads its energy over lamps three to five times a hull's width, so it stays dark through
  its working hum and shows only at its loudest: nothing from the Bastion (35) or the Foundry
  (25, or 55 producing), while a Bastion striking the Order's instant refit (80) shows. Its
  collar carries the rest, as it carries everything a structure's loudness reports
  ([ui-ux.md](ui-ux.md) §3.5). No own entity at live SIG 0–15 contributes a splat, over
  every input.
- **Ping.** A ping at least doubles the area a hull's halo lifts past 10 % luma, for any hull
  resting at SIG 64 or under.
- **The lamp.** Lamp pixels are unchanged with the halo on, within 1/255 on at least 99 % of
  them, at every station. A lamp behind a ridge at the low (12°) camera adds nothing.
- **Darkness.** The conn canvas keeps at least 95 % of its pixels under 10 % encoded luma,
  and loses no more than 1.5 points against the halo-off frame, at every capture camera on
  both maps and both ratios. The frame with the HUD is reported beside it; the HUD already
  holds that frame at 62–83 %. The lit world released the 95 % floor
  with the rest of the luminance cap, and the 1.5 points stand.
- **Flash.** One hull's ping changes no more than 0.6 % of the frame and 5.5 % of any
  third-by-third window at the close camera, counted by WCAG 2.3.1's pair: the 2× bound
  #1001 read. One hull changes state at most once every 3 s.
- **The collar.** The loudness collar draws above the conn canvas and is never covered. At
  rest its core keeps at least 3:1 contrast against the halo-on pixels beside it, at the
  home and close cameras; at a ping it keeps 3:1 on at least 90 % of its track.
- **Cost.** It spends only what gate 6 allocates.

**Off, and when it is unavailable.** "Lamp halos" is a toggle in Settings
([ui-ux.md](ui-ux.md) §14). Off, no halo pass runs and no halo target is held, so the
frame is the canvas pass and the chromatic split after it. Reduced motion keeps the halo,
because its flare is a change of state and the state is the message. The halo turns itself
off for a view only when that view fails its capability check, run when the halo turns on
and after a context restore: a renderable half-float colour target, framebuffer-complete
with its depth texture; a canvas stencil buffer; a depth copy that blits without error;
and a known clear read back from the half-float target. On a failure the stored choice is
kept, Settings says "Not available on this display", and the probe gives the reason. A
software rasteriser is not a reason, since half-float targets render under SwiftShader.

**What it is not.** It is not world light: the world-light families keep "no halo recipe"
([style-neon-noir.md](style-neon-noir.md)). It is not an interface glow: the glow recipe's
two-layer cap binds interface elements, and the collar keeps its two layers. It reveals
nothing the client did not already resolve, because it reads only own entities and their
live SIG.

**Where the numbers live.** The gate's 15 and 35 are SPEC, from gate 3, beside
`SIG_GLOW_EFOLD` in `glow.ts`. The rest are TUNABLE, in the halo's own module: the 20 m²
energy and its SIG-80 cap, the ceiling and the toe, the 1.69-tap kernel and the 0.6/0.3/0.1
weights, the 0.6 px floor, the 2 m bias, the 1,024 site cap and the build default. All are
frontend-only, because no other package reads them. The reach is derived from the chain and
stored nowhere.

**Hull portraits** take this halo rather than a bloom of their own
([#1015](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1015)):
`tools/hull-renders/scene.html` draws the game's frame and runs this pass at each hull's
idle SIG, with its three widths multiplied by the hull's drawn length in the portrait over
its drawn length at the close camera, so a portrait shows the close camera's halo magnified
with the hull. Drawn length is the draw's scale, pixels per metre at the hull times its
length, not its span on screen: the same at any heading or camera angle, so the halo grows
as the hull's metres do. At 900 px of view 1,800 m out and a portrait's 940 px a hull, the
widths grow 10.5 to 27.3 times, past the blur's seven taps, so a portrait starts the
three levels whole octaves further down, a 2 × 2 downsample each (`chainShift`); the game
never does. The 20 portraits are re-rendered once.

#### Shallow caustics — SPEC

*Decided for [#1006](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1006):
there are none, and the reason is canon rather than budget.*

A caustic is sunlight focused by a clear, moving surface into a bright moving pattern on
whatever lies under it. This ocean has no clear sunlit water. The sunlit layer is the Lid,
the sour top 150 m, pale and milky since the Collapse, and the Sounding of 141 found white
water to the horizon ([world.md](world.md) "The Salinity Collapse", "The Sounding"). Milky
water scatters light; it does not focus it. What reaches the first clear water under the
Lid, where the Commune's kelp plateaus begin, is a dim light from everywhere above and
nowhere in particular, and that light is already drawn: the water ramp makes the Lid the
brightest water a hull can loiter in and fades it down the column ([Reading the
Water](#reading-the-water)), and the shared rig's environment map grades from a cold
overhead to the deep water below with no sun in it (the SPEC above). By 400 m there is
nothing left to pattern, and most factions live below that line
([systems-depth.md](systems-depth.md) §1).

So the rule is a prohibition, and it binds the four places a caustic could have appeared:

- **Terrain never carries one.** World light is points and seams, never area glow, in
  exactly five families ([style-neon-noir.md](style-neon-noir.md) "World light"); a moving
  light pattern on the ground would be a sixth family and area glow at once.
- **No hull, structure or prop carries one at any depth.** The depth a hull sits at is
  read from the water it stands in, never from a pattern on its skin; a pattern that
  brightened with shallowness would be an instrument drawn in the world, and instruments
  live on the HUD ([style-neon-noir.md](style-neon-noir.md) "World light", rule 4).
- **The Lid's underside does not shimmer.** The surface is finished, not a hope
  ([world.md](world.md) "There is nothing up there", "Writing rule"), and a lit, moving
  ceiling is an invitation drawn in light. The ramp's brightest stop is the whole of what
  the Lid shows.
- **No pass is reserved for it.** Gate 6 allocates nothing to caustics; the halo's four
  steps are the only full-screen work after the canvas pass.

Options written and rejected, so a later reader can overturn the call in one comment:

1. **None — taken.** Costs nothing and matches the canon above.
2. **Caustics on hulls in the Lid only, fading out by 150 m.** Costs a depth-keyed texture
   term in the shared rig. Rejected: it needs clear water the Lid does not have, and it
   makes the one place no one should want to be the one place that looks alive.
3. **A diffuse down-light on own hulls above 400 m, no pattern.** Costs a term in the
   rig's environment weighting. Rejected as a duplicate: the PMREM environment and the
   water ramp already say this, and a second copy of the depth reading on the hull drifts
   from the first.

Reopening this means a biome whose water is clear and sunlit, which no map has and
[world.md](world.md) rules out; it would amend that document first.

#### Bevels and baked occlusion — SPEC

*For [#1002](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1002), row 3 of the
audit below: the kit's bevel measured over the library before anything is added to it, and
the first model given a baked occlusion map, with what that map is allowed to touch.*

**The bevel is a plate's.** `tools/hull-models/kit.mjs` rounds a `plate` or a `plan`, a slab
extruded from a plan outline, with one chamfer segment `bevelM` proud of the outline, and that
is the kit's only bevel: a box, a cylinder, a lathe, a sphere or a torus has a square edge and
no option for another. A GLB cannot say whether a slab was extruded or whether its rim is a
chamfer, so `node tools/render-stack/bevels.mjs` runs every model script and sums what each
export reports it is built from (kit.mjs `census`: the geometry each part holds, and whether an
extruded one was bevelled). A part here is a scene mesh, which is what a script adds and the
export names; row 6 below counts GLB primitives, a different unit. A plate is every extruded
part, the kit's and the faction modules' own, and so is a bevel: `factions/hadron.mjs`
`frameBlades` chamfers its own, and two of the Knights' three are its. At `9e3bfae2`:

| Navy | Models | With plates | Parts | Plates | Bevelled |
| --- | --- | --- | --- | --- | --- |
| Bathyarch Consortium | 24 | 10 | 3,424 | 27 | 5 |
| Pelagia Commune | 24 | 16 | 1,189 | 69 | 15 |
| Abyssal Directorate | 22 | 4 | 1,734 | 19 | 7 |
| Hadron Knights | 24 | 14 | 971 | 75 | 3 |
| Environment props | 14 | 0 | 162 | 0 | 0 |
| Library | 108 | 44 | 7,480 | 190 | 30 |

Three readings follow, and they bound what the row can do:

- **Plates are 3 % of the library.** 3,403 parts are boxes and 2,128 are cylinders, 74 %
  between them; 190 are extruded plates. The razor edge the audit named is, in most places,
  a box's or a cylinder's, and the kit's bevel does not reach it. A chamfered box would. It
  is a new primitive, which the row excludes, and a chamfer switched on across 108 approved
  files is 108 shape decisions taken at once; if one is wanted it is taken per model, by the
  designer under rule 3 of [asset-prompts-3d.md](asset-prompts-3d.md), with
  `tools/hull-models/diff.mjs` as the witness, and it starts in that document.
- **Of the plates, 16 % are bevelled, and the spread is doctrine before it is coverage.**
  The Knights' 3 of 75 is "square-edged is what an Order wing wants" (kit.mjs `plate`), and
  razor-thin lines are their light ([style-neon-noir.md](style-neon-noir.md) "Faction accents
  on a neon-noir ground"): not a gap. The Commune's 15 of 69 is the one to read for coverage:
  the kit calls the navy "soft-edged by doctrine", yet 54 of its 69 plates have none: four
  of its five shared kinds carry 29 plates, none bevelled, the Chorister and the Spinner five
  each the same, and its membranes and intake scoops are extruded square
  (`factions/pelagia.mjs` `membranes`, `intakeScoop`, both deleted since by #2028). The Consortium's 5 of 27 and the
  Directorate's 7 of 19 carry a bevel where the hull's own numbers give one (a slab's,
  plough's, scoop's or fan plate's `bevel`) and none otherwise.
- **The count is the library at the commit named.** It moves whenever a model does, so a
  later reading re-runs the script rather than trusting this table.

So the row adds no primitive. Bevelling a Commune plate is a shape decision on an approved
model, one hull at a time, and the designer's to take; this section records where the
candidates are.

**The occlusion map is baked by the script that builds the model, and read by the conn view
alone.** A model opts in by one argument to its export (`tools/hull-models/kit.mjs`
`exportGlb`'s `occlusion`), and `tools/hull-models/occlusion.mjs` does the rest at build time,
so the map is reproduced on every machine `npm run check:models` runs on and compared there
with the committed file, a texel to two grey levels and a corner to 1/4,096 of the atlas, an
eighth of a texel at 512². The
bake lays every part on one atlas on its own UV set (`uv1`, glTF `TEXCOORD_1`), in charts
grown over shared edges within 50° of a seed face and cut until each fills its box; from
every texel it casts 64 cosine-weighted rays and shades the texel by every solid face they
meet within a reach of a quarter of the model's longest axis, the nearer the darker; and it
writes the map as one 8-bit PNG into the binary, named on every solid material at strength 1.
A haze neither shades nor carries it (`glb.mjs` `occludes`). No vertex moves: a vertex two
charts share is split, and `diff.mjs` reads the baked file as unchanged.

What the map may touch is set by where three applies an `aoMap`: the indirect light alone,
the ambient and the environment of the shared rig, never the key or the rim, and never
emissive. So gate 3 holds unaltered, a lamp in a crevice as loud as its SIG; gates 6 and 8
are untouched, no pass, call, triangle or second projection; and the chart never sees it,
because intake's albedo pass copies colour and base map into an unlit material and nothing
else (`hull-intake` page.html), so the five maps of a baked model are byte for byte the maps
of the bare one. That is the non-target control of [Shared model
lighting](#shared-model-lighting--abyss-render-stack), kept.

The first model is the Knights' Bastion, this session's choice where the issue asked for one
reviewed asset and the owner's comment for one reviewed hull, taken in the open in the pull
request's Options: reviewed on
[#960](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/960) and
[#1011](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1011), pre-built at every
opening, and a dome with ribs and conduits lying on it that a map has something to say
about. At 512², 744 charts fill 36 % of the atlas at 0.45 texels a metre, 64 rays to 110 m,
13 s to bake. `bastion-hadron.glb` goes from 118,892 to 416,948 bytes, 170,426 of them the
PNG and the rest the second UV set, the split vertices, and the fifteen parts that read a
sibling's buffer and now carry their own (`audit.mjs` counts 7,010 primitives → 7,025). The
library goes from 19,440,664 to **19,738,720 raw bytes** and from 2,366,027 to **2,564,136
gzipped**, 1.5 % and 8.4 %. On the GPU three uploads the PNG as RGBA8 with mipmaps, 1.33 MiB
a model at 512², which is the line gate 6 of [graphics-standards.md](graphics-standards.md)
holds a model to.

The first hull is the Consortium's Bulwark
([#1111](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1111)), the owner's choice
where the issue named it a candidate, taken in the open in the pull request's Options: the
longest of the four hulls on a trim sheet, 150 m of tiers, turret and citadel on a slab. It is
the first file to carry both, the sheet's layout on UV0 and the map on `uv1`, and the layout
runs first, so a vertex the bake splits keeps its place on the sheet. At 512², 1,025 charts
fill 70 % of the atlas at 1.38 texels a metre, 64 rays to 37.5 m. `bulwark-bathyarch.glb`
goes from 331,428 to 587,556 bytes, 170,852 of them the PNG, and `audit.mjs` counts 7,027
primitives either side. The library goes from 19,770,008 to **20,026,136 raw bytes** and from
2,579,880 to **2,769,351 gzipped**, 1.3 % and 7.3 %, and twelve materials carry a map, seven
of them the Bulwark's. A close conn-view frame of one of four staged Bulwarks draws 42 calls
and 149,434 triangles before and after, and 21 textures where it drew 20
([frames](screenshots/issue-1111/README.md)).

Which model is baked next is a call per model, not a switch. Each costs a quarter to a third
of a megabyte raw and a bake on every `npm run check:models`: on one i7-6700K the Bastion's
takes 13 s and the Bulwark's 57 s. A hull drawn at 60 m has less for a map to say than a
150 m one.

#### UV layout and trim sheets — SPEC

*For [#1005](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1005), row 6 of the
audit below: a UV layout the kit writes, a sheet the kit draws, and the first hull on it.*

*The Consortium's sheet is [coats](#the-consortiums-coats) since
[#2296](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2296). What
this section measures of that navy, its laps, its rivets, its bytes and its frames, is the grey
sheet it wore until then. The layout is how the other three navies' models are still laid.*

**UV0 is laid out by the script that builds the model, in metres.** Until this, UV0 on a
part said only that it merges (kit.mjs `uvAlike`): a three constructor carried its own 0..1
parameterisation, an extruded plate its outline's metres, a sweep zeros, and nothing sampled
any of them. A model opts in by one argument to its export (`tools/hull-models/kit.mjs`
`exportGlb`'s `trim`, a navy's table such as `factions/bathyarch.mjs` `TRIM`), and
`tools/hull-models/trim.mjs` lays every part at export, before the occlusion bake lays
`uv1`: each triangle on the plane of the part's frame its face is most along, plates running
along the part's longer in-plane extent from the part's own edge at one wrap of the sheet per
**24 m**, and the shorter extent spread over one of four bands of **1, 2, 4 or 8** strakes,
the band whose strakes come nearest **6 m** over it — a 60 m deck gets eight of 7.5 m, a 14 m
flank two of 7, a rivet one. A round part (a cylinder, lathe, sphere, torus or capsule, by
its geometry's type) is unrolled instead, whole 12 m plates round its girth, so the unroll's
seam falls on a plate seam along the even strakes and mid-plate along the staggered ones,
and its caps laid flat. The part's frame is the world's, turned by whatever the part is
yawed or tilted off the nearest axis, so a part square to the axes or a quarter turn off
them lays on the world's planes, and a box the Sentinel Turret yaws 29° keeps its seams
along its own edges rather than across them (#1107). A round part of four facets or fewer
round its axis is not a curve but plate cut and welded, so it is laid flat as a box is
([#1124](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1124)). Unrolled by
angle, the two triangles of one tapered facet took two maps, and a joint mid-facet
zig-zagged at the diagonal, 95 texels of the sheet on the Harvester's bow apron. The rule
reads the facet count alone, not the taper, so a straight cable and a wedge lay alike.
On a tapered round of more than four facets that kink stays
([#1447](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1447)): measured over the
6,866 such facets on the 31 laid models, it is under a pixel at the conn view's 3 px/m on 97 %
of them and 6.75 px at most, on the Bastion's dome skirt, and it is left rather than laid one
map per facet, which steps every joint at every facet edge, or cut into rings, which spends
triangles under gate 6. What #1447 moved is the unroll's seam: a facet's triangles now close
the same way round the cut, so the plate between the two ways round — a tone's step at an odd
plate count — falls on a facet edge and not down a diagonal, as it did across the Harvester's
ballast caps: none of the 31 models lays one across a diagonal now. `roundAxis` counts each
corner once, so a squat drum unrolls about its own axis and no longer lays its caps as sides
([#1501](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1501)). No
vertex moves: a vertex whose corners disagree
is split, as the occlusion bake splits a chart's edge, so `diff.mjs` reads the file as
unchanged and `check.mjs` compares the layout to 1/4,096 of the sheet.

**The sheet is the navy's, drawn not painted, and carries luminance only.** `drawTrimSheet`
rasterises the four bands from the navy's numbers — two plates a wrap with half a plate of
stagger on alternate strakes, seams, weathering beside them, a patchwork between plates from
an integer hash, a 0.015 grain — so it is reproduced wherever the script runs and compared
texel by texel. One sheet
serves every model of its navy, so no GLB carries it: `tools/hull-models/sheets.mjs` draws
each navy's table once into `packages/frontend/src/assets/trim/<navy>.png`, `check.mjs`
holds that file to the draw, and a laid-out model carries only its UV0 and, on every solid
unlit material and no lamp, the sheet's name in the material's `extras`. The conn view
attaches the sheet to the tagged materials at load (`trimSheets.ts`, one texture a navy for
the page's lifetime), as `map`, which three multiplies into the material's colour. That
colour is the faction's ink, recoloured from the active palette at load (`rosterModels.ts`,
gate 4), so hue is still the palette's and the sheet says only where a plate ends. It never
reaches `emissive`, so gate 3 holds unaltered, and it adds no pass, call or triangle, so
gates 6 and 8 are untouched. The sheet is held bright for the register the conn view puts a
navy on (`CLADDING_CEILING`): the Consortium's grey one read a mean of **0.86** in linear light, so
its models landed a seventh under it. Sorrowgate's triplanar surfaces
([visual-reboot.md](visual-reboot.md)) are kept: the laminate multiplies `diffuseColor`
after three's `map_fragment`, so a Commune hull in the tutorial wears both, the sheet under
the laminate, and `packages/frontend/test/trimSheet.test.ts` holds the chain.

**A joint is drawn for the camera that reads it, in metres on both axes.** The sheet first
gave its seam in texels, and a texel is 4.7 cm along a plate but 19 cm across a strake of
the two-, four- and eight-strake bands, so a butt was drawn 9 cm wide and a strake seam
38 cm. The conn view draws a hull at about 3 px/m, where the butts mipmapped away and a
hull read as stripes, and the 0.08 patchwork, the one signal coarse enough to survive,
moved a lit hull by a grey level or two. So since
[#1107](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1107) the Consortium's
joints were laps in metres, a **0.25 m** seam at **0.4** of the plate beside a lit lip as wide
and **0.8 m** of weathering, over a patchwork of **0.12** and rivets **0.14 m** across. Its coats keep the seam, the weathering and the
rule: a joint is about a pixel's shadow beside a pixel's light at the conn view's range. The
patchwork it kept at 0.12 still drew as one brown, which is what #2296 took up. The sheet is
filtered at
four taps (`TRIM_SHEET.ANISOTROPY`, Sorrowgate's number), so a deck seen from the low
camera keeps its plates, and the lit table and the portraits filter it the same
(`tools/hull-renders/trimSheets.mjs`); that is a sampler state, not a pass, call or texel
more.
On the GTX 1070, with ten Bulwarks on screen at `capture.mjs`' four cameras on Ventfront,
gate 6's queued GPU time reads 0.71 to 0.96 ms at pixel ratio 1 and 1.32 to 1.91 ms at 1.5,
at four taps and at one alike within 0.03 ms a camera
([readings](screenshots/issue-1107/anisotropy-gate6.json)). The fight station's opening
fleet is read below, once the Consortium's others were laid; Sorrowgate's Consortium
delegation is contacts, which the conn view never draws as geometry, so it has no sheet to
read. The Directorate's sheet below takes the same four taps; its own GPU reading is the
one #1108 leaves open.

Embedding the sheet in each file was the first cut and the owner's call to reverse: 31 KB a
model that gzip cannot shrink, 2.9 MB over the 94 navy models were every navy given a sheet,
and a re-export of every model on a sheet whenever one of its numbers moved. Apart from the file,
a navy's look is one PNG and one table, and a model's part of it is a layout and a name.

Unlike the occlusion map, the sheet reaches the chart: the sprite bake hands intake's albedo
pass the navy's sheet (`hull-intake` `bake.mjs --trim`, which `tools/hull-maps/build.mjs`
passes for a model named for a navy with one), so the Bulwark's baked sprite carries the
same luminance detail at 4 px/m, which is gate 4 applied — the bake takes the albedo's
luminance and recolours it — and its height and emissive maps are byte for byte what they
were. The sheet reaches the sprite's value and not its ink: the bake also writes a finish
pass, the albedo without the sheet, and the sprite reads each pixel's share of ink from it,
as the mesh reads its material
([asset-prompts-3d.md](asset-prompts-3d.md#chroma-falls-as-value-rises--spec-2151),
Block 2b, #2158). A sheet of coats reaches it as a shade: how light the mix is at each texel
against that finish with nothing on it. The lit table (`tools/hull-renders/inspect.mjs`) and the portraits
(`tools/hull-renders/render.mjs`) attach the sheet too, by the name each material carries, as
`trimSheets.ts` does ([#1112](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1112),
`tools/hull-renders/trimSheets.mjs`), so a reviewer judges the plates the conn view draws; an
untagged model renders byte for byte as before. The lit table's `--before` column takes the
sheet as it stood at that revision, so a change to the sheet itself shows in a before and after.

The first hull is the Bulwark, the owner's choice where the issue asked for one hull, taken
in the open in the pull request's Options: the hull #540 opened with, a slab with three tiers
and patchworked flank plates, riveted plate its brief, and the roster's most flat plate.
Its 162 parts lay 2,116 faces flat and 436 unrolled — 2,076 on the one-strake band, 244 on
two, 76 on four, 156 on eight — and split 80 vertices. `bulwark-bathyarch.glb` goes from
324,608 to **331,428 bytes**: 2,560 the split vertices and the rest the glTF JSON naming
them and the tags; the library goes from 19,738,720 to **19,745,540 raw bytes** and from
2,564,136 to **2,567,479 gzipped**. The Consortium's sheet is **46,837 bytes** once, in the
client's assets (31,159 before its laps, ramps and grime), and on the GPU three uploads it
as RGBA8 with mipmaps, 1.33 MiB a navy present at 512², the line gate 6 holds the occlusion
map to per model. A second Consortium script passes the same table and re-exports itself
alone, which is how the rest of the navy was laid (below); another navy's plate starts in its
own faction module, as a table and a drawn sheet.

The rest of the Consortium ([#1107](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1107))
is laid on that table: twenty-two of its other twenty-three models, fourteen hulls and eight
structures, each script passing `bathyarch.TRIM` as the Bulwark's does. Their 3,103 parts lay
**43,040** faces flat and **20,834** unrolled — 50,978 on the one-strake band, 5,854 on two,
2,156 on four, 4,886 on eight — and split **7,556** vertices; no vertex moved, `diff.mjs`
reading every shape unchanged, and the Bulwark re-exports byte for byte. Every file is
metre-true, its length the design length, so a plate is 12 m in the water as in the script.
Seventeen of the twenty-two carry a flat part turned off the axes, which the layout lays in
its own frame (above): before it did, the Sentinel Turret's housing, the Bio-reactor's booms
and the Bastion's quarters took seams across their own edges. The frame re-lays 21 of the
Directorate's Light Scout's 32 parts too, as that hull was drawn until
[#2075](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2075), its segments, tail
plates, limbs and telson each a few degrees off the axes, and moves the UVs of three lamp boxes on the Knights' Responsory
that nothing samples. Both keep their raw bytes; zlib's gzip takes the Light Scout from
13,173 to 11,677 and the Responsory from 15,676 to 15,477, and the Light Scout's sprite is
rebaked, 4,213 to 4,280 bytes at the same luminance, where the Responsory's is byte for byte.
The Reed is byte for byte. A part turned exactly 45° ties to
the lower axis, so of four diagonal arms — the Vent Tap's exchangers, the Sentinel's feet,
the Baffle Barge's emitter fins — two pairs lay alike, each pair the other turned end for
end. The Harvester waited on
[#1124](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1124): its bow apron is a
four-facet taper, and unrolled by angle its seams zig-zagged where the facet's two triangles
disagreed. Laid flat since, it went on the sheet, its four finishes tagged, its file from
66,644 to 104,928 bytes and its sprite from 4,925 to 26,511. The rule re-laid nine more
models' four-facet parts, the wedges on the Corvette, the Cruiser as that hull was drawn until
[#2075](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2075), the Spark and both Light
Scouts, the Responsory's barrel, and the cables of the Gantry, the Bastion and the
Slipway. Each shape reads unchanged under `diff.mjs`.

The sheet is on `hull_black`, `iron_grey`, `oxide_rust` and `hazard_amber` wherever a model
carries them, and three finishes stay bare, the owner's calls. `baffle_foam`, the Baffle
Barge's vanes and pads, is foam and not lapped plate. `amber_lamp_unlit`, the lamp family's
base, which five models wear dark, stays bare as the Order's and the Commune's
do. `ground_rust` is `oxide_rust`'s hex under a second name
([asset-prompts-3d.md](asset-prompts-3d.md)) on the ground a structure stands in — the
Bio-reactor's kelp holdfast and the Vent Tap's basalt chimney, lobes and apron — which under
the rust's own name wore its rivets, while the feet, clamp and flanges bolted into it keep
their plate (`ventWellhead` takes the clamp's finish apart from the rock's for that).

The files grow more than the Bulwark's did, since the layout lays each part where it stands
and gives a geometry two parts shared a copy each, with UVs of its own (`layoutTrim`); the
Bulwark shared none. The twenty-two go from 6,041,688 to **7,129,644 bytes** raw and from
445,186 to **605,182** gzipped, the Corvette from 132,708 to 301,128 as its 59 position
buffers become 138; the library goes from 20,026,136 to **21,114,092 raw bytes** and from
2,769,351 to **2,927,652 gzipped**, and 97 materials carry a trim tag where 13 did. The
sprite rebake changes the albedo alone: twenty-two maps from 228,610 to **1,371,793 bytes**,
the Bastion's from 45,554 to 319,791, since the sheet's grime and grain do not compress as
flat ink did. The heights and emissives are byte for byte what they were, so every glow
stays where gate 3 put it. Each sprite reads 0.83 to 0.87 of its old linear luminance, the
Beacon the darkest, and the Bio-reactor and the Vent Tap 0.89 and 0.90 with their ground
bare. Delivery is the cost: a Consortium opening on Ventfront — the Light Scout, two
Caissons, a Harvester, the Bastion and a Foundry — fetches 36,311 gzipped bytes more model
and 404,825 more sprite, the Bastion's map most of it.

Gate 6 is read on the GTX 1070, unpaced and queued, main's files against these at pixel
ratio 1 and 1.5 ([readings](screenshots/issue-1107/gate6.json)), with no staging, since the
first client takes the Consortium by default. Ventfront's opening, four hulls and two
structures on screen, draws the same 56 to 57 calls and 150,676 to 150,696 triangles and one
texture more, 21, the sheet; queued GPU time reads 0.85 to 0.98 ms at ratio 1 and 1.48 to
1.85 ms at 1.5, within 0.06 ms a camera of main's. The fight station draws 59 calls and
150,984 triangles either side and reads 1.00 and 1.65 ms against 0.95 and 1.64. Sorrowgate
does not move: 30 to 38 calls, 46,607 to 46,634 triangles and 11 to 17 textures before and
after, and its GPU time within 0.02 ms, since its six own hulls are the court's
([mission-sorrowgate.md](mission-sorrowgate.md) §2). [The conn view](screenshots/issue-1107/conn-view.png)
shows the opening's laid models close, main on the left and this on the right, and
[the lit table](screenshots/issue-1107/lit-table.png) each laid model's conn row.

The Directorate's sheet ([#1108](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1108))
keeps that layout machinery, but not the Consortium's rectangular patchwork or its
numbers above. Its substrate is segmented chitin: **8 m** tergites, **6 m** target strakes,
two tergites per **16 m** wrap. The `tergite` draw mode curves each transverse seam by
**24 texels** at 512², meeting the next strake's curve without a longitudinal grid.
The **1.5 texel** seam sits at **0.45** of the shell's light; **8 texels** of shadow at
**0.14** strength lie under the overlap, with a clean lip on the other side. Five faint
growth lines follow each segment's curve at **0.035** strength, fading at the lip;
**0.04** segment tone variation and **0.01** grain sit under a **0.98** light ceiling.
These are surface marks, not new geometry, rivets or biolights. The Light Scout was the
first hull, as that hull was drawn until
[#2075](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2075): its carapace and
tail exposed the sheet in the opening fleet, while its three photophore domes kept their
approved resting light. Other Directorate models remained unlaid. The sheet has the same 512² sRGB, mipmapped RGBA8 upload and page-lifetime ownership
as the Consortium's: **1.33 MiB** once per navy present, no extra draw or triangle.
That Light Scout's GLB grew from **60,388 to 68,612 bytes** (+8,224; gzip 8,598 to 13,173),
with **32 parts and 468 triangles** unchanged; its layout split 73 vertices and tagged
three cladding materials. The sheet is **37,757 bytes**, mean linear luminance **0.938**.
Only the fallback albedo changes: normal, height and calibrated emissive intake maps
remain byte-identical. [The hull comparison](screenshots/issue-1108/hull-review.png) shows
the sheet, maps and bare-file shape check; [the close scout pair](screenshots/issue-1108/scout.png)
and [four in-game views](screenshots/issue-1108/views.png) show the shipped material.
The [before](screenshots/issue-1108/before.json) and [after](screenshots/issue-1108/after.json)
counts stay at 53–54 draws and at most 148,239 triangles; textures rise from 20 to 21.
These are Chrome/SwiftShader visual captures at 1080×675, not GPU timing evidence:
the standard 240-frame capture timed out, so the four views were held for four seconds
each. The offline intake, lit-table and roster-sheet harnesses accept
`PLAYWRIGHT_CHANNEL=chrome` to use installed Chrome when bundled Chromium is absent.

**Evidence follow-up (#1108).** Independent visual reviews now cover all three
comparison sheets: the hull/maps, close scout and four-camera view. The four-camera
review found no obvious silhouette, faction-colour, HUD or acoustic-overlay regression.
Its cameras are comparable, not pixel-identical: small eye/focus offsets and different
simulation states prevent attributing every changed pixel to the trim. Survey distance
does not resolve the trim; the close scout pair, not the survey frame, shows its detail.
Still images do not establish temporal stability while the camera moves.
An independent code review of `d62ffa62` → `c720cfa6` also found no significant
issues, covering the drawing branch, layout opt-in, tests and browser selection.
This closes the review-coverage gap left by the unavailable automated review service;
it is not a claim that the service itself recovered.

**Still open: hardware measurement and motion.** The follow-up runner exposes only
`hyperv_drm` on `/dev/dri/card1`, with no GPU render node. A longer SwiftShader capture
cannot close the hardware timing gap, and the four-second captures above do not satisfy
the standard 240-frame dwell. On a GPU-equipped desktop, compare the baseline `d62ffa62`
and trimmed assets at the same camera and Directorate fleet state, using
`tools/render-stack/capture.mjs` with a headed browser, `UNPACED=1` and `VIEW_DPR=1`,
then `VIEW_DPR=1.5`. Retain the renderer identity, four views and `readings.json`;
require `software: false`, `gpuTimer: timing`, at least 240 frames per camera and the
queued load longer than the measured frame. Review a moving-camera pass for seam
shimmer as well. Select the Directorate **before readying**: the stock `drive.mjs`
readies its default navy before invoking `--steps`, so passing the capture module alone
does not prove this navy was measured. No GPU-time or motion pass is claimed here.

The Knights' sheet ([#1109](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1109))
keeps the layout machinery and takes a third draw mode, `facet`, for a navy whose Block 2 brief
was polished pale alloy and mirror facets when it was drawn and whose Responsory block is "fine ceramic panelling
over the whole hull, seams tight ... no rivet": an aligned grid with no stagger, lap, rivet,
grime or ramp. Panels are **4.5 m** by **4 m**, two a **9 m** wrap — the facet rule's own grain
(Block 2c cuts a mirror facet at a 3 m chord), and the half metre over four is parity: a round
part unrolls at whole plates round its girth, and between 4.31 and 4.97 m the Responsory's blade
(19.4 m round), horn (17.4) and drive (8.1) come out at four, four and two, so a butt on one
beam has its twin on the other. Each joint is a hairline **0.2 m** wide at **0.4** of the light,
centred on the joint, under a flat chamfer **0.2 m** wide each side at **1.0**, brighter than
any panel, so close in a joint is light-dark-light and at the conn view's 3 px/m the hairline
takes 14 to 33 % off the pixel it crosses by where it falls; 0.15 m took 10 to 23 % and
mipmapped to a rumour, and the Consortium's 0.25 m reads as plate. Panels sit at **0.96** under
a **0.04** tone keyed on the strake's distance from its band's middle, so every band is the
same turned over — which is how the layout lands a keel-centred part's port face against its
starboard and a port part against its twin — and no grain, since a mirror has no tooth and the
grain is the one mark that does not mirror; measured texel for texel, no band differs from
itself turned over by a level and the wrap closes to the level. The table's `mirror` key is
the layout's half of that: a flat face laid along the beam measures its plates from the
centreline out rather than from the part's own low edge — from the inboard edge on a part
wholly to one side, and from z 0 on a part across the keel, set half a plate out so the
centreline is mid-plate and a plate's index keeps its parity under the mirror, where a joint
on the centreline would swap the tones — because that low edge is inboard on a starboard part
and outboard on its twin, and the first layout put the port wing seams' joints at other
distances from the keel than the starboard's. A round part takes the same rule
([#1375](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1375)): one wholly to one
side unrolls as its starboard twin turned over, its angle from the inboard line, and one on the
keel unrolls from its crown, half a plate on, so the mirror takes each plate to itself at any
count. The Consortium's and the Directorate's tables do
not set it, and their layouts and files are byte for byte what they were. The table's
`untagged` keeps the sheet off `satin_crystal`, a cut stone's `satin_table` and the lamp family's
unlit finish `satin_seam`:
violet stone and a dark seam are not panelling, so all three are laid out and left bare, and the
lamps are never tagged. The Responsory is the first hull, the owner's choice: its 48 parts lay
**584** faces flat and **572** unrolled — 856 on the one-strake band, 120 on two, 40 on four,
140 on eight — split **138** vertices (140 since #1375) and tag two materials, `shadow_indigo` and `pale_alloy`
(`satin_indigo` and `satin_alloy` since #2255, with 32 triangles more where a
plate steps in under its edge).
`responsory-hadron.glb` goes from **104,480 to 110,156 bytes** (zlib's default gzip 13,098 to
15,676, as `tools/render-stack/audit.mjs` measures) with
its 48 parts, 1,156 triangles and outline unchanged; no triangle moved, so the sprite rebake
changes the albedo alone (`responsory-albedo.png`, 7,191 to 19,047 bytes, 21,963 since #1375, the wings' butts drawn
at 4 px/m) and the height and emissive maps are byte for byte what they were, the glow on its
gate-3 target of 3.10. The sheet is
**1,653 bytes**, flat fields compressing where plate and chitin do not, at a mean linear
luminance of **0.899**: under the Directorate's 0.938, over the 0.857 of the Consortium's grey one, so a
polished navy is not darker than riveted plate on the register the conn view puts it on. On
the GPU it is the same 512² RGBA8 upload with mipmaps, **1.33 MiB** once per navy present, no
draw or triangle more. With four staged Responsories on Ventfront, read on the GTX 1070 at
`capture.mjs`' four cameras, calls and triangles are the same before and after (49–50 and
143,656–143,756), textures go from 20 to 21, and gate 6's queued GPU time reads 0.70 to 0.82 ms
at pixel ratio 1 and 1.29 to 1.68 ms at 1.5, within 0.02 ms a camera either side
([readings](screenshots/issue-1109/gate6.json)). [The conn view](screenshots/issue-1109/conn-view.png)
and [the lit table](screenshots/issue-1109/lit-table.png) show the panels; the GPU readings
were taken on the first layout, which `mirror` moved in UV values alone. The skin's
symmetry is measured by [the mirror measure](screenshots/issue-1109/mirror.mjs): the sheet at
interior points of every tagged triangle against the sheet at the mirrored point, through a
16-texel blur. The flat skin differs from its mirror by under **3** sRGB levels everywhere, where
the first layout had up to 29 % of a wing or panel seam's samples over 8, and the emitter barrel,
one plate round with its joint and the unroll's wrap on the keel line, by 3.7 at most. Every
round part mirrors at its corners, the ring stays included, which before #1375 carried their
butt on the inboard face of one and the outboard face of the other. Between the corners the
rounds do not quite: the layout sets `u` per corner from the angle, so a joint that falls
mid-facet where the facet tapers follows the triangle's diagonal and kinks, under a pixel at the
conn view's 3 px/m but on the horn's widest facets, 2.8 px, and the drive's, 1.1 px, and the mirror
of a diagonal is the other one, on the blade, the horn, the drive and the resonator rings. **4.1 %** of the tagged area (243 of 5,898 m²) differs from its
mirror by more than 8 levels, 4.2 % before #1375 and 4.7 % before `mirror`, all of it on those
rounds, and [#1447](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1447) measured
the kink and left it. The barrel, four facets round, is laid flat since
[#1124](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1124), within 2.7 levels
of its mirror, and the 4.1 % does not move. A round part's end caps laid from world position rather than the part's centre
(`layoutMesh`) are the layout's too, and
[#746](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/746) holds them.

The Commune's sheet ([#1110](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1110))
keeps the layout machinery and takes a fourth draw mode, `grown`, for a navy whose Block 2 brief
is "grown chitin-and-algae composite hull with growth rings ... nothing is painted": no plate at
all, so no butt, lap, rivet, ramp, grime or stagger. It was drawn again for
[#2280](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2280), and accepted on
24 December 2026 with the hulls and the structures that wear it
([issue-2280](screenshots/issue-2280/step-1/README.md#on-the-gtx-1070)). Until then it drew four thin lines a strake,
and at the conn view's nearest zoom they moved 113 pixels of a 50,700-pixel crop of the Reed: a
mark is drawn for the camera that reads it, and no player read those.

- **Growth zones, in the sheet's lower half.** A body grew a zone at a time, as a bracket fungus
  does. Each zone is palest at its lip and falls away behind it to a dark groove. Down each band
  they come about **6.5 m** apart, each from 0.62 to 1.47 of that by an integer hash, and climb
  from **0.21** of the light to a lip that stands up to **0.55** short of full. The lip wanders
  **±1.3 m** as it goes round and a line **0.6 m** wide under it is darker still, because a
  regular ring is a machine's. Increments of 1.5 m and a mottle of 0.22 are for the near view.
- **A zone runs round a part as far as its pole.** The layout runs `v` along a round part's skin,
  from one end to the other, so a zone is a girdle round a pod or a stem and as wide on a blunt
  nose as on the flank behind it. On the other navies' sheets `v` climbs the axis, and a nose that
  has turned over past 45° is laid flat, as a cap: here that showed as a patch with a hard edge.
- **An orb is banded fore and aft.** A dome's pole faces the camera, and zones that ringed it
  closed on it there in a star. So an orb whose own axis stands up, a dome, a husk or a bladder,
  is ringed about a level line along the keel, as a hull is, and its poles stand at its outline
  (`levelLine`). It is so whichever way the orb is longer: the last husk of a row is broader than
  it is long, and would lie across the others. The Bastion's dome alone runs athwart, as the
  owner's frame has it, so the pod on its crown reads off it (`bandAthwart`). A spindle keeps the
  axis it stands on. An orb's plate is stretched as its strake is: on that dome, 359 m long, a
  strake is over three times its nominal, and a wave that was not stretched with it was a saw
  tooth.
- **Two leaves, in its upper half.** A fin's veins run from its root to its tip and out to its
  margin, which no strake does. So each leaf is drawn whole, root at `u` 0 and tip at `u` 1: a
  midrib, laterals swept toward the tip and alternating, nine a side on one and eight on the
  other, and a net between. A script lays a fin's face on one of them corner by corner
  (`tools/hull-models/trim.mjs` `leafUv`), and the layout leaves that part alone. There are two
  because the Commune refuses a mirrored pair: port wears the second.
- **A fin is a pale rim and a face let into it.** The plate a fin always was wears
  `growth_ridge`, and with it the outline, so no plan moves. Its top is cut out where the leaf
  goes, and the leaf closes the hole edge to edge and flush, stopping 0.42 m short of the plate's
  edge on a blade 7 m across or more. Nothing lies under a leaf, so no zoom lets the two fight. A
  face laid 5 cm over a whole plate did: a step of the depth buffer is 4 cm at the 2,600 m a match
  opens at, and 15 cm at 5,000 m. And a lamp or a ring stands on a fin as it always did. 48 leaves
  lie in the navy's fins, wings, flukes and beds. A swallow tail takes two, one a lobe, but for the
  Reed's and the Rootstock's, which take one down the keel. A blade on edge is all rim, and the
  Cruiser's lit frills stay the lamps they were.
- **The sheet is dark, and the recolour gives some of it back.** Its mean is **0.361** in linear
  light, where the Directorate's is 0.938 and the Knights' 0.899, because a zone is mostly the shade
  behind a lip. A sheet can only darken the ink. So a finish under this one stands at **1.9** times
  its place on the register (`TRIM_SHEET.LIFT`), and averages two thirds of that place with its
  lips over it. A hull's skin is authored paler as well, and averages 0.067 where it averaged
  0.07. A leaf averages 0.08 where a bare fin was up to 0.16, and a yard's skin 0.048 where it was
  0.07: both are darker, as the picked frames have them.
- **The Bastion and the Foundry wear it three and a third times the size**, a strake at 20 m and a
  zone at about 22, and the other six yards wear it at a hull's. Both are as the owner's frames
  drew them.

`mirror` is off. `untagged` leaves the pale bare, `growth_ridge` and `spore_pod`, since a zone is
read against it, with `bio_vein_unlit`, the vein family's unlit base, and `grown_steel`, the
structures' fitted collars and pipes and the one thing on a Commune model not grown.

Nothing on this sheet is a joint, so the plate, **16 m**, is two things only: the count a round
part unrolls at, and the period of everything that varies along `u`, the wander and the mottle,
each a whole number of cells a plate. That period is what closes an unroll. A round part unrolls
at whole plates, and one plate is half the **32 m** wrap, so a field repeating only every wrap met
itself half a field out of phase at a one-plate part's seam: #1110's first sheet left a row of
dark diamonds down the Reed's port beam, 51 levels off.

An end cut square is still a cap, and it is measured from its own centre here. On the other
navies' sheets it is measured from the world's origin and runs on past its band, onto another band
of plates; here it would run into the leaves.

The sheet is 256 texels along and 1,024 up, where the other navies' are 512 square. A zone wants
rows, and half of them are the leaves': at 512 a side a row was 0.86 m of the Cruiser and 2.6 m of
the Bastion, and a lip was soft and stepped at the near camera. It is **160,169 bytes**, and all
twenty-eight of the navy's models wear it, tagged on six finishes: `chitin_hull` and
`algae_membrane`, the yards' `deep_chlorophyll` and `algae_hull`, the Spore Veil's
`algae_teal_dark` and the Submersible's `growth_ring_dark`. On the GPU it is as many texels as a
square one, **1.33 MiB** with its mipmaps once the navy is present.

The Commune is Sorrowgate's navy too. The tutorial's triplanar laminate multiplies `diffuseColor`
after `map_fragment` with the sheet under it, on the escorts and the two tenders
([mission-sorrowgate.md](mission-sorrowgate.md) §5).

#### The Consortium's coats

*Accepted as built on 24 December 2026, by the owner, on the named GPU's frames of the hulls and the
yards that wear it ([#2296](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2296);
[issue-2296](screenshots/issue-2296/step-1/README.md#on-the-gtx-1070)). The numbers of the table
below are SPEC, and `tools/hull-models/test/coats.test.mjs` holds it to the navy's `TRIM`.*

A grey sheet multiplies a navy's ink, so it can say how dark a plate is and nothing else. The
Consortium is "hazard yellow, rust bleed", with "older armour showing through newer plate"
([factions.md](factions.md)). Rust and worn paint are each a second thing to say of a plate, and
no multiple of one ink says them.

- **The sheet holds three shares a texel, and no colour.** Red is the light a plate keeps by its
  age, its seams and its dirt. Green is how far it has rusted. Blue is where its paint has worn
  off. `tools/hull-models/coats.mjs` draws it from the navy's `TRIM`
  (`tools/hull-models/factions/bathyarch.mjs`) with no random number in it, and
  `npm run check:models` holds the committed file to the draw.
- **The client mixes each finish from it, once, at load** (`packages/frontend/src/game/coats.ts`):
  the bare plate, the paint where it holds, the rust that got in, and the light over all of it.
  What a plate, the paint and the rust are is a table of the finish's own
  ([The Consortium's hull finish](asset-prompts-3d.md#the-consortiums-hull-finish--spec-2296)),
  and their hues are the palette's (gate 4).
- **So a finish is one texture, worn as any colour map is.** The mips are of the colour and not of
  the shares, which paint chips would alias in. And the lit table, the portraits and the chart's
  bake mix with the client's code (`tools/hull-renders/trimSheets.mjs`), so none can draw another
  plate than the game's.
- **The hull's own lamps light its paint** ([#2309](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2309)).
  The program takes the factor they burn at, one number a hull
  (`packages/frontend/src/game/modelLighting.ts` `installLampLitPaint`). Painted gear dims by it
  whole, the steel in its chips too. On a plate only a number is paint, so the texture holds apart
  the light that paint gives, in the alpha an opaque plate has no other use for, and the program takes
  off what the lamps no longer do. The plate round a number stays as it is. It is light that is held
  and not a share of the texel, because light is what a mip averages: a number far off dims as it
  does close by.
- **Every plate is one of three ages.** On the sheet 45 % of it is new and keeps 0.9 to 1 of its
  light, 38 % is middling at 0.7 to 0.8, and the rest is old at 0.46 to 0.58. Age runs in patches,
  since a yard replaces a stretch of plate at a time. A plate is 9 to 21 m long in a strake of 6 m,
  so few joints line up with the next strake's.
- **Rust runs with the water:** aft on a hull and down on a yard, from the seam ahead of it and
  from each rivet. On old plate half of the streaks pass 3.8 m and one in ten 8.5 m. A face may lie
  either way across the water, so the sheet holds its plate twice.
- **Paint goes at the edges and the rivets first,** and off an old plate before a new one. What
  shows is the steel.
- **Two bands are paint and not plate.** One is a hazard strip in slanting bars. The other is the
  ten stencilled figures.
- **A number is cut into the plate it stands on.** The export splits the faces under it along the
  edges of its figures' cells and lays those faces on the figures. So it adds no part and no draw,
  nothing stands proud to flicker, no outline moves, and a closed part stays closed
  (`tools/hull-models/test/coats.test.mjs`). It runs on over the patches and seams that lie on
  that plate, as paint does.
- **The layout is UV0 in metres still, with four differences.** One wrap is 48 m. A face under
  1.9 m across is a fitting and wears plain metal. A part starts on a plate its name picks, so two
  of a size need not match. And a yard's plate is a hull's grown with the yard, whole at 90 m and up
  to three times that, since a hull's plate on a yard read as brick.

What draws the plate and its rust. What the table leaves out, the dirt, the lip over a seam and the
noise that ages a plate and wears its paint, is TUNABLE:

| What | Key in `TRIM` | Value |
| --- | --- | --- |
| Width of a strake, and what one wrap of the sheet covers, metres | `strakeM`, `wrapM` | 6, 48 |
| Lengths a plate comes in, metres | `lengthsM` | 9, 12, 15, 18, 21 |
| The least and the most light a new plate keeps, a middling one, and an old one | `tones` | 0.9, 1, 0.7, 0.8, 0.46, 0.58 |
| Rust all over a plate, by its age | `film` | 0, 0.05, 0.22 |
| Width of a seam, metres, and its light beside its plate's | `seamM`, `seam` | 0.25, 0.3 |
| Rivets: how far in from the edge, how far apart, and their radius, metres | `rivet inM`, `pitchM`, `radiusM` | 0.55, 1.2, 0.17 |
| How far rust runs from a seam, by the plate's age, metres a noise scales | `trail seamM` | 2.4, 5.5, 9 |
| The same from a rivet | `trail rivetM` | 0.9, 1.8, 3 |
| How strong it starts | `trail strength` | 0.6, 0.85, 1 |
| A pair of hazard bars, metres | `barsM` | 2.4 |

It costs no pass and no tap. Four models ask one draw more, for paint they had none of: the
Submersible, the Bastion, the Refinery and the Sentinel Turret. The file is 478 KB, where the grey one was 47. On the GPU it is
four textures at 512 × 1,024, one a finish, and 10.67 MiB with their mipmaps where one took 1.33
([graphics-standards.md](graphics-standards.md) gate 6). Mixing in the shader instead would hold
one texture, do that work again for every fragment, and alias the chips.

#### Ranked audit and remaining work

The baseline is commit `1df288a` (28 September 2026), not the earlier #286 scene.
`PerspectiveView.ts` submits the world directly through WebGLRenderer with no tone
mapping, environment, shadow-map enable or composer at that baseline.
`tools/hull-renders/scene.html` instead configured ACES, PMREM, shadows and a bloom
composer, a lighting reference rather than a runtime implementation to copy; since
[#1015](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1015) it draws the conn
view's frame.

| Rank | Upgrade | Verified starting point and boundary |
| --- | --- | --- |
| 1 | Shared rig, tone mapping, PMREM | Landed first ([#1008](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1008)). The tutorial rig promoted to every match, with ACES and the static PMREM above; no model edits or full-screen pass |
| 2 | Lamp core, then a lamp halo ([#1001](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1001)) | The lamp core landed ([#1021](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1021), [#1029](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1029)). From #1001's readings the owner picked the full-screen route, drawn after the canvas over a depth-only copy of its depth; "Lamp halo — SPEC" above and gate 6's line specify it, on by default behind its setting since the owner approved its frames |
| 3 | Bevel coverage and baked AO ([#1002](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1002)) | Both landed ("Bevels and baked occlusion — SPEC" above). Coverage measured: 30 of 190 extruded plates are bevelled, and plates are 3 % of 7,480 parts, so no primitive was added. The Knights' Bastion carries the first baked occlusion map and the Consortium's Bulwark the first hull's ([#1111](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1111)), each on its own UV set, read by the conn view alone, its silhouette unchanged; the next model is a call per model |
| 4 | Vignette, chromatic split, camera sway ([#1003](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1003)) | All three are built ([Atmosphere rides on top](#atmosphere-rides-on-top-in-screen-space)). The vignette and the sway use no pass. The split is a colour copy and one full-screen draw after the halo, and gate 6 allocates both. Existing shader-driven kelp sway and water fog are different effects; do not duplicate them. Respect gate 8 and reduced motion |
| 5 | GLB gzip ([#1004](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1004)) | Built. The nginx image's `mime.types` names no `glb`, so `packages/frontend/nginx.conf` names the type in the models' own location and gzips them at level 6. Delivery cost, not frame quality |
| 6 | UV layout and trim sheets ([#1005](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1005)) | Landed on all four navies: the Consortium's Bulwark and, since [#1107](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1107), its other twenty-three models, the Harvester since [#1124](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1124), and one hull a navy for the other three: the Directorate's Light Scout ([#1108](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1108)), the Knights' Responsory ([#1109](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1109)) and the Commune's Reed ([#1110](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1110)), its other twenty-seven models since [#2280](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2280), each on its navy's sheet ("UV layout and trim sheets — SPEC" above). At #1005, 6,863 of 7,025 primitives carry UV0 and 13 carry `uvAlike`'s zeros, but attribute presence is not a layout: the Bulwark's 162 parts are laid out in metres by its script, and four materials are tagged for the Consortium's sheet, one PNG a navy attached at load, luminance only, hue still the palette's. Sorrowgate's triplanar surfaces are kept under it; the next hull in the Directorate or the Knights is a call per hull |
| 7 | Shallow caustics ([#1006](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1006)) | Decided: none. The sunlit layer is the milky Lid, which scatters rather than focuses, and the water ramp already carries what light reaches the Shelf ("Shallow caustics — SPEC" above). Nothing to build |
| 8 | WebGPU/TSL ([#1007](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1007)) | Defer migration until a separate feasibility decision. Water, survey, surface and sway shader patches depend on the current WebGL pipeline; this is not a renderer-constructor swap. The feasibility note ([webgpu-feasibility.md](webgpu-feasibility.md)) was read against r187 on 27 December 2026: every patch has a TSL equivalent, one output node holds gate 3 for every lit material, and the halo's depth copy works. One-pixel points still cost gate 6 triangles, and the patches to rewrite went from 8 to 37 in twelve weeks |

Over the model library as it stood at `1df288a`, `node tools/render-stack/audit.mjs`
counts **17,819,812 raw bytes** and **2,211,283 gzip bytes** over 108 source GLBs with
Node's default gzip settings. It reads the library as it stands, so the bytes move
whenever a model does: with the Bastion's and the Bulwark's occlusion maps it counted
20,026,136 and 2,769,351, and twelve materials with an occlusion texture ("Bevels and baked occlusion — SPEC" above),
and with the Consortium's other twenty-two on its sheet (#1107) it counts 21,114,092 and
2,927,652, and 97 materials with a trim tag. Then 4,578,876 of those bytes were primitives
byte for byte another's in the same file, since GLTFExporter shares one only between parts
holding one geometry object. With each written once and both nodes pointing at it
([#1125](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1125), kit.mjs
`shareAlike`), 90 files are re-exported, every part and UV bit for bit as before and every
material equal at float32, and the library counts 13,643,272 raw bytes and 2,628,937 gzipped; the raw fall is larger
than the duplicates because the JSON lists fewer accessors. Parts alike only in part still
wrote 2,737,452 bytes of accessors twice: two boxes of different widths share their normals,
UVs and index, and the Bathyarch submersible's reinforcement bands their corners but not
their UVs. With each attribute and index
alike written once as well ([#1129](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1129),
the same function), 98 files are re-exported under the same readings, the Knights' Bastion
now writing the occlusion strength of 1 its file had left to glTF's default. The files hold
8,635 accessors rather than 16,225, and the library counts **9,517,896 raw bytes** and
**2,457,017 gzipped**.
Those are sums over the source library, not a browser's initial download: Vite hashes
assets and the client loads them by need. A solo match on the default map, its build at
`c771ca8` served by nginx 1.24 through `nginx.conf` and the image's `http` settings, fetched
13 of the 108 models before its requests stopped: **1,213,200 bytes** raw and **150,459**
gzipped, by nginx's access log. The whole load fell from 4,546,477 bytes to 3,483,736. The
same load at `7788976` fetched 19 JS and CSS files, **2,238,882 bytes** raw; gzipped at the
models' level ([#1038](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1038)),
they sent **754,104**, and the whole load fell from 3,532,664 bytes to 2,047,886. The
rank retains the issue's visual priority, and WebGPU is not a prerequisite for the other
seven.

### Reading the Sea Floor

The ground has a shape now ([systems-depth.md](systems-depth.md) §1), and the player has to
be able to read it without being told. Three things, in order of how loudly they should
speak:

- **Depth is luminance.** The gradient rule above, applied to the map itself: shallow ground
  is the brighter end of its biome's colour and deep water the darker. It carries no hue of
  its own — a plateau in kelp is still kelp-green, only paler — because hue belongs to the
  biome and the biome is what the Echo Layer prices sound by. A player should be able to see
  the trench, the shelf and the vent line as terrain before they know any of the numbers.
  Where two biomes meet, each fill eases into the other across 60 m of the cell edge
  (`BIOME_BAND_M`, [#1532](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1532)),
  the two meeting half and half on the line. Inside that band a pixel carries a mix of two
  biomes' hues, and nowhere else: the coast the survey ink dashes on the edge is still the
  PF line, so which biome holds a cell is read from the ink, never from the band. A hard cut
  printed the 250 m grid back onto every authored ramp, vein and dome as a staircase of
  colour. Rock keeps its solid coast and takes no band. The free-water study draws its
  band and its coast on its rounded edge instead ([map-visuals.md](map-visuals.md) §4, the
  study's clause).
- **Ground you cannot enter speaks in the interface voice.** Whether ground blocks you is not
  a property of the ground, it is a relationship between the ground and *your* hulls: a ridge
  that stops a deep raider is open water to a scout. So it is drawn only while something is
  selected, in the cyan the HUD uses to tell you things
  ([style-neon-noir.md](style-neon-noir.md)) — never in threat-red. Being unable to cross a
  ridge is not danger; it is information, and the difference matters when the same screen has
  to show both.
- **A roofed passage is a hole under a ridge, and its route is drawn on top.** The water
  above a ceiling is no water at all ([systems-depth.md](systems-depth.md) §1), so the conn
  view stands the roof up as stone, risen like a mesa and always clear of the ceiling it
  lids, and bores the passage under it. Where
  the passage meets water deeper than its ceiling, the stone ends in a lintel at the ceiling
  depth and the mouth is open beneath it. Where it meets shallower ground or rock, the side is closed
  ([three-layer-ocean.md](three-layer-ocean.md) §5). A tunnel is still invisible from above
  by construction, so its line is drawn on the ridge and on the sonar scope. The line runs
  along the passage, mouth to mouth. It is public map data like every other part of the
  ground: everyone can see that the passage exists, and nobody can see who is in it.
- **Your own hull under a roof turns that roof to glass.** While one of your hulls is inside
  a passage, its whole roof draws translucent, so the hull and its plumb line stay readable.
  Only your own force opens a roof: the conn view holds no other hull's position, and a roof
  that cleared for a contact would be a detection drawn in stone.

The order matters. Terrain must stay quieter than contacts — "RTS readability > realism" —
so none of this may compete with a return for attention. If a player cannot find the enemy
because the seabed is shouting, the seabed is wrong.

What gives the ground its shape at the survey dolly is not on this list, because it is not
ground: **survey ink** — the coastlines, hue-neutral and a constant pixel wide —
is specified in [map-visuals.md](map-visuals.md) §4, with the ladder that keeps it below
the quietest map-furniture outline and below your own unselected detection ring in §5.

Within a region, the ground is allowed **texture, not information**. The renderer lays a
deterministic detail relief under the authored floor. The lit world lights it as it lights
the ground, and the campaign board's chart has its light painted in, from the shared key
light. So a vent field reads as broken ground, the trench floor as pressure-eroded stone,
and coral ruins as terraced right angles — "Environmental Shapes" below, become pixels.
The free-water study cuts its coral as wandering benches instead
([free-water-slice.md](free-water-slice.md) §9, "Crater walls").
Its amplitude belongs to the biome (SPEC: the per-biome table lives in
`packages/frontend/src/game/seabed.ts`, values TUNABLE), it is centred on the authored fill
rather than drawn under it (below), and it is **render-only**: the simulation never reads it,
no gameplay quantity — floors, collisions, PF, detection — may ever derive from it, and it
must never out-shade an authored terrain step. It is what the ground looks like, never what
it is.

**Texture is centred on the fill, and capped under the ink.** Until
[#1103](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1103) the fill was a
ceiling. A darken-only texture can only draw shadows. At the home dolly the ground sits near
20 of 255, so those shadows moved too few code values to read, and the silt detail below
stayed at two fifths of #967's target. The owner lifted the ceiling on two conditions. Under
them the ground averages to its fill, where the 5–10 % band was authored, rather than the
5 % or so under it where darken-only texture had held the home plateau:

- **No texture averages brighter than its fill.** What is painted is centred: the mottle, the
  silt's grain, and on the chart the relief, where a face turned to the key light lifts and one
  turned from it darkens. Over many of its own scale — the relief's and the mottle's
  wavelengths — it averages to the fill or
  under it, within a thousandth of the fill. So wherever the eye averages, the ground keeps
  its brightness, the fills keep the 5–10 % band, and depth keeps reading as luminance.
- **No pixel lifts past 0.15 of its fill** (`TERRAIN_LIFT`): the bake's texture takes 0.05
  of it and the silt detail the rest. The ladder sets the cap ([map-visuals.md](map-visuals.md)
  §5). Its tightest pair, tritanopia's unselected ring over rung 5's floor, ties once the
  palest fill is lifted by 0.19. At 0.15, rungs 4 to 6 still clear each other over the lifted
  ground, and a lit face lifts the palest fill by 0.017, under the quietest line of survey
  ink's 0.034 over it. Rung 7's recorded break on the chart widens to the standard palette
  there, which the owner accepted and §10 of that doc records.

What stays darken-only is everything that is not texture. `depthShade` does, because
luminance is depth. An authored step's hillshade does, because a lit shelf edge would read
as shallower ground. And the cliff shadows, a mesa's rim and a seated stone's scour do,
because each is the shadow of something.

Three further layers of the same texture-not-information rule:

- **Albedo mottling.** Beside the relief, each biome's fill carries a faint
  luminance-only variegation — sediment, growth, scatter — from an independent noise
  channel in the same bake. It is hue-preserving by construction (all three channels
  scale together, because hue belongs to the biome and the biome is what sound is
  priced by), centred on the fill under the same cap as every texture, and its per-biome
  strength lives in the `seabed.ts` table with the relief numbers.
- **Rock speaks in stone.** Ground that admits no water — mesas, trench walls, the
  rock over a roofed passage — is the one ground with no propagation factor to
  encode, so it takes no biome fill: it renders in the hue-neutral stone ramp
  (`rock-face` / `rock-shadow`, [style-neon-noir.md](style-neon-noir.md) "The
  stone"), with its own relief — jagged, cliff-lipped, shadowed at the base where a
  mesa meets open ground. Its crags are texture, centred on `rock-face` like any other;
  its rim and its cliff shadow darken only. The ramp sits below the palest biome fill on
  purpose, and stays there lifted: 1.15 × `rock-face` is still under the palest fill. Ground
  you can enter always speaks louder than ground you cannot, and the cyan blocked-ground
  overlay stays the only voice that says "not for *this* hull".
- **A roof takes its biome's shape, never its hue.** The stone over a passage wears the relief
  row of the ground it stands in: the Coral Ruins' laid blocks, in courses down its sides, or
  the Resonance Field's broken bumps. Until
  [#2373](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2373) it was one flat
  colour between ground that had both, and the Underworks is 44 % roof. Its mottle is one gain
  on all three channels, under the texture rules above, and its slope leans the stone to the
  light. Neither marks a route or a mouth
  (`packages/frontend/src/game/roofStone.ts`). Accepted on 26 December 2026.
- **World light.** Terrain-owned light exists in exactly five families, spec'd and
  capped in [style-neon-noir.md](style-neon-noir.md) "World light": **vent ember**
  points in `#E06A2B` (SPEC — deliberately redder than Bathyarch's hazard amber),
  flickering on the 5 Hz sonar grid; **flora biolight** tips on kelp and living
  coral; the **crystal seam** in resonance crystal; the **civic lamp**, a steady
  `#B8875A` point on the Upper Concourse, the one ground that was built (#1533); and the
  **ore trace**, a dull `#7A5634` glint on a few lumps of each nodule bed (#1555). All
  five are points and seams, never area glow, with the vent ember as the brightness
  ceiling: decoration for ground the map already declares hot, alive, charged or
  built — deterministic per
  map, render-only, and carrying no state, never brightening with activity,
  occupancy, or anything else a player could read as a signal. In a match the seafloor is lit
  by them and by the Lid's glow, and that light may leave the 5 Hz grid
  ([Two layers, two laws](#two-layers-two-laws)). Each vent chimney breathes lit smoke
  ([The vents at work](#the-vents-at-work)). On the campaign board's chart the seafloor
  stays unlit, and a chimney breathes steam in the ember's hue (#1514): soft
  puffs leave its mouth, climb straight up and thin out, each puff dimmer than an ember at its peak.
  The climb steps on the same 5 Hz grid. Reduced motion holds either column still.

#### Silt detail and seated stones — SPEC

*For [#1083](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1083): #967's dune
study, made fit for every map, and promoted to every match on
[#1103](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1103). It was painted first, as
a hillshade. The lit ground takes it as relief ([What is built at High](#what-is-built-at-high)),
in the shape [Long ridges and cracked basalt](#long-ridges-and-cracked-basalt) gives it, and that
is the one way it is drawn since 30 December 2026.*

The bake draws the ground at 7.8 m a pixel, so at the home dolly, about a metre a pixel,
a plain is one smooth wash. The target asks for low silt dunes and
current ripples running east–west, shallow scours, and faceted stone half-buried in the
silt ([issue-967](screenshots/issue-967/README.md), round 2). It is a fourth layer of
texture, not information, and it obeys every rule above: render-only, deterministic
and hue-preserving.

**Silt detail** is four terms shaded in the terrain's own fragment shader. Dunes, ripples and
scours are hollows, from 0 to 1: the ground in one takes less of the light. Grain is the silt's
own colour, painted and signed, in [−1, 1]: it darkens and lifts about the fill. The biome's
strength says how strong each may be:

| Ground | Dunes | Ripples | Scours | Grain | Sum |
| --- | --- | --- | --- | --- | --- |
| Open Water | 0.25 | 0.07 | 0.05 | 0.03 | 0.40 |
| Kelp Forest | 0.18 | 0.04 | 0.10 | 0.06 | 0.38 |
| Thermal Vein | 0 | 0 | 0.16 | 0.10 | 0.26 |
| Abyssal Trench | 0.14 | 0 | 0.08 | 0.04 | 0.26 |
| Resonance Field | 0.18 | 0.04 | 0.08 | 0.06 | 0.36 |
| Coral Ruins | 0.10 | 0.05 | 0.08 | 0.08 | 0.31 |
| Rock | 0 | 0 | 0.12 | 0.10 | 0.22 |

The table is the ground's reading of its water. Loose silt drifts where the current runs,
so open water carries the most. Kelp baffles the current, and a vent field is broken
basalt with no silt to ripple. The trench is still water over pressure-eroded stone, swells
without ripples, and rock admits no water at all.

- **The layer is capped by its table.** No term exceeds 1, so a pixel loses at most its row's
  sum. No row may exceed **0.40**, which a test holds. The number was set in paint, where a
  full-strength authored face darkens the fill to 0.58 and the detail at its worst held 0.60.
  Capped at half a face, 0.21, the painted layer moved one pixel in ten by a single code value,
  and its texture read nothing; at 0.40 two in five moved and the dunes showed
  ([issue-1083](screenshots/issue-1083/README.md)). What 0.40 comes to in light is
  [Long ridges and cracked basalt](#long-ridges-and-cracked-basalt)'s to say.
- **Nothing lifts but the grain.** A hollow only takes light, so a crest and level ground stand
  at the fill. Grain is centred on the lattice's mean byte, so a patch of silt averages at or
  under its fill. It lifts the
  bake's pixel by at most 1.15 / 1.05 − 1, about 0.095, so with the bake's own 0.05 no pixel
  passes `TERRAIN_LIFT`'s 0.15 of its fill.
- **Dunes** run in crests 110 m apart across the current, meandering over 420 m. The lee
  face is the far 30 % of each dune, down-current. Each map's current comes from a point off
  its edge, and the crests are arcs about that point
  ([#1560](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1560)): a distance
  keeps the crests 110 m apart wherever they turn, so two plateaus never share a crest line.
  One crest line on every map read as
  corduroy, the only large regularity on an organic floor. A second field on
  the meander's 420 m lattice fades them in and out, down to a quarter of their strength. They
  are the low swell between the lit ground's long ridges, which run on the same arcs.
- **The current's source**, in metres east and south of the map's north-west corner:

  | Map | East | South | The water |
  | --- | --- | --- | --- |
  | The Ventfront Divide | 4,000 | −2,500 | Over the north trench, fanning south across the divide |
  | Abyssal Rift Corridor | −2,500 | 3,000 | Off the west end, down the rift |
  | Kelp Labyrinth | 4,000 | −12,000 | Far north, nearly straight south |

  The Kelp Labyrinth's cold-shock currents cross in a saddle, south-east on one diagonal and
  south-west on the other ([hazards.md](hazards.md) §8), and no one source draws both. A far
  one keeps every lee within 60° of the current over each site, so the floor never says the
  water runs the other way. A map with no source of its own, every mission map today, takes
  one 60,000 m north of its centre: across 10 km of map its crests stay within 6° of
  east–west.
- **Ripples** lie 7 m apart, parallel to the ridges and settled in their troughs. A
  ripple's hollow is its lee. A ripple draws
  while it spans 8 pixels and is gone at 3. **Scours** are hollows on a 38 m field,
  drawn out 1.8 times longer along the current
  ([#1573](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1573)). They take
  one heading a map, the flow at its centre: a turn that varied across the map would shear
  the field, the further from its origin the more. So they run north–south on the
  Ventfront Divide and the Kelp Labyrinth, whose centres the current crosses heading south,
  and east–west down the Abyssal Rift Corridor.
  **Grain** runs at 3 m and 1.3 m, each octave whole from 6 pixels and gone at 3.
- **The layer fades with distance.** It is whole through 2 m a pixel and gone by 8, so the
  survey dolly sees the bake and the ink and nothing else: no second map grid.
- **Strength follows the cell.** One texel a cell, filtered between cell centres, as the
  bake's relief does. The amount of texture fades across a biome edge while the field
  stays one continuous function of position, so no authored rectangle prints on it.
- **The shader hashes nothing.** Its noise is a 128 × 128 lattice of hashed bytes in one
  page-lifetime texture, four fields to a fetch, read as value noise by shifting the
  coordinate by the smoothstep of its fraction. A sine hash keeps few bits at map
  coordinates in single precision and differs between GPUs; an integer hash cost the
  named GPU up to a millisecond a frame. Nine fetches a fragment, and nine texels more where the
  ground is basalt.
- **Order.** It lands after the bake's colour, and before the veil, the light and the
  fog: the veil drains the finished ground in display terms. The survey ink is a layer of its own
  over it. Ink
  lifts darker ground further, but the ladder already weighs ink over black, the fully
  drained veil, so darkening cannot break it. Ink lifts paler ground less, so the
  ladder's tests also weigh it over the palest fill lifted by the whole cap.
- **Cost.** No pass, draw call or triangle. One RGBA8 texture of one texel a cell, 4 KiB
  on a 32 × 32 map, one byte a cell that says where the floor is basalt, and the 64 KiB noise
  lattice, once a page. GPU time is read on the
  named GPU (gate 6, [issue-1083](screenshots/issue-1083/README.md),
  [issue-1103](screenshots/issue-1103/README.md)).

**Seated stones.** The stone props stand sunk into the silt by a share of their own
height: `env-open-boulder` 0.3 (1.8 of its 6 m), `env-vent-basalt` 0.15 (1.2 of 8 m) and
`env-trench-slab` 0.3 (4.2 of 14 m). The share is never more than half, so the approved
silhouette still stands. The models do not change; their instances stand lower.

Each seated stone leaves a **scour** in the bake, on open ground only. Its radius is half
its footprint at its own scale. The ground darkens to 0.7 at and under the stone, a
shallower dip than a full face, and recovers by 2.2 radii up-current and across. The
scour runs 1.6 times further on the lee, down-current, away from the map's source,
where the current drops its silt
([#1573](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1573)). The room names
its map before it sends the ground, so the bake knows the source from its first frame. It stays inside its stone's own cell, faded to nothing over the last radius before
the edge, like an ember's glow. A ground delta's rebake of the touched cells and a ring
then redraws every scour it moved. Being in the bake, it costs nothing per frame, and fog,
veil and ink treat it as ground.

**Promoted on #1103.** The layer draws in every match, and the stones seat on every shipped map.
Sorrowgate's look seats none, and its paved court takes no silt
([sorrowgate-arch-study.md](sorrowgate-arch-study.md#12-in-the-lit-world)). A development build opened with
`?seabed-detail=0` draws the ground without them, for an on/off pair; no shipped build can.
The switch is one predicate, `seabedDetailEnabled` in
`packages/frontend/src/game/seabedDetail.ts`.

### Reading the Water

The ground has a shape and now the water has a body. This section is the sibling of
"Reading the Sea Floor" above and deliberately reads like it, because it is the *same
rule* pointed at the other half of the frame: **depth is luminance**, applied to the
medium rather than to the floor of it. The two agree, so a far ridge and the water in
front of it are the same brightness family, and the horizon stops being an edge wherever
the far ground is as deep as the water drawn behind it. Far ground at another depth stays
darker or brighter than that water, and the edge left there is the depth, kept on purpose
([free-camera.md](free-camera.md) Phase 5).

In a match the ramp's brightness stands and its one blue is released:
the water wears the hue of the biome under it, in a token of its own, and light
scatters in it ([Two layers, two laws](#two-layers-two-laws)). The reason given below for
one blue is answered rather than dropped. A hue that is the biome's reads as that biome's
base propagation factor, which is true, as the ground's hue does. A match's composite adds that
water, where the ground's own light was lost to it and where there is no ground
("The water is a medium", [What is built at High](#what-is-built-at-high)). The three terms below
are the medium's law. As they are written, to the one blue, they draw the campaign board's chart.

It exists because freeing the camera exposed that it did not ([free-camera.md](free-camera.md)
§9). A pinned 55° filled the frame with seabed; a camera at 12° spends most of the frame
looking through open water, and open water used to draw nothing at all — `scene.fog` was a
*distance* fog over geometry, so where there was no mesh there was only the clear colour.

Three terms, one table. `packages/frontend/src/game/water.ts` transcribes this section, and
its `WATER_RAMP` is the table — SPEC by reference, the way the biome relief's numbers live
in `seabed.ts`; the stops are TUNABLE, the shape is not.

- **The column is a ramp, and only a ramp.** Depth 0 to 3,000 m maps to one blue that
  changes brightness and never hue, because hue belongs to the biome and the biome is what
  the Echo Layer prices sound by — water that carried a hue could be read as a propagation
  factor. Three of its six stops are the column's own rather than an artist's: the **Lid**
  at 150 m is the brightest water a hull can loiter in, the **thermocline** at 1,200 m is
  where the ramp puts its knee because below the column's one physical boundary the light
  story is over, and **3,000 m** is `UI.background` exactly — the deep end of the new ramp
  is the flat colour the game already had. Nothing about the abyss changed. No line is
  drawn at the thermocline in the water: it is an inflection, not a boundary. Since
  [#1988](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1988) no mark shows
  it on the ground either ([map-visuals.md](map-visuals.md) §4).
- **Distance fades into the water the thing is standing in.** The fog over geometry takes
  its colour from the *fragment's own depth*, so a trench and the shelf beside it are the
  same distance away and fade to different darknesses. That is the luminance rule governing
  the air between the camera and the ground as well as the ground itself. It deliberately
  does not read the camera's depth: the column is drawn at 0.22 world-metres per metre, so
  any dolly past a few hundred units lifts the eye clear of the surface and its height
  stops being a depth at all.
- **Where there is no geometry, the same water is drawn anyway.** One screen-filling pass
  unprojects each pixel to a world-space ray, and grades the ramp from the **focus** — the
  one depth in the frame that is the player's own statement and is always in water
  ([free-camera.md](free-camera.md) §4 clamps it to the column). Looking down darkens,
  looking up lightens, and both happen because the ray goes there rather than because the
  screen has a top and a bottom. That is why it is a world-ray shader and not a vertical
  screen gradient: a screen gradient would be an atmosphere pass that rotates with the
  projection, and §5 of [free-camera.md](free-camera.md) keeps that prohibition verbatim —
  the *player* may turn the camera, an *effect* may not.

Beside the three, **marine snow**: particulate in the near column, and the only one of the
four with structure to parallax, which is most of why a low shot feels like water rather
than like a gradient. It **sinks, and only sinks**. A lateral drift would be prettier and is
not available — a current is a real mechanic with an authored bearing published to the
client ([hazards.md](hazards.md)), so moving particulate sideways states a direction, and
would state the wrong one everywhere outside a current site. Falling states nothing, because
everything falls. It fills the column as a slab rather than a box, because 3,000 m of water
drawn at 0.22 is 660 world units thick against a map eight kilometres across. And it fades
out as the camera climbs out of the column, which is a gate-7 requirement before it is an
aesthetic one: at the home dolly the eye is nine kilometres of drawn column above the
seabed, and every mote up there lands in front of lit ground and brightens it. The reward
for going down into the water is that the water is there.

**Texture, not information**, under the same law as the seabed relief: the simulation never
reads any of it, no gameplay quantity derives from it, and nothing about it is state. The
water never brightens with activity, occupancy or anything a player could read as a signal.
The lamp halo is an own lamp's light, gated by its entity's live SIG and faded by extinction
alone, so the water itself still never brightens.

**The colour is absolute; the reach is relative.** A metre of depth is the same colour at
every zoom, so the luminance rule is never scaled or lied about. How far the medium reaches
follows the dolly, because the alternative fails gate 7: a true clear-water visibility of a
couple of kilometres makes the strategic dolly — which puts the eye twenty kilometres out —
a uniform black wash with the player's own base inside it, and a chart nobody can read is
not a view. So the reach breathes and the ramp does not. The falloff is exponential-squared,
which keeps the subject of the frame crisp (about 9% fog one dolly out) and dissolves it
from roughly three dollies.

It is one setting, `waterDensity` ([ui-ux.md](ui-ux.md) §11). Distance fog reduces contrast,
and §11 makes that a control rather than a preference — and it can be one without argument,
because the only things distance hides are the player's own hulls and the ground they stand
on, so turning it down can only ever reveal more. The ramp does not move with it.

**The arch study's distance grade.** On 29 October the owner licensed one exception, for the
Sorrowgate arch study's normal-view refinement
([sorrowgate-arch-study.md](sorrowgate-arch-study.md) §11) and nowhere else, and on
23 December 2026 shipped it with the arch
([#2265](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2265)): in the tutorial,
public ground beyond the focus faded further into the
water it stands in. A fragment's range past the focus distance adds to the fog factor,
linearly up to 0.35 extra at a reach of 0.58 of the dolly, 1,500 m at the opening, so the
reach still breathes with the dolly and the ramp does not move. It takes the fade's colour from the fragment's depth, as above, so it carries no
hue, and its extra is multiplied by `waterDensity`, so 0 draws none. No match draws it since
30 December 2026: the lit water takes the far ground of itself
([§12](sorrowgate-arch-study.md#12-in-the-lit-world)). It is left on the props of Sorrowgate's own
ground where the campaign board and its travels draw them, which is where it always reached the
chart. Every other look keeps the falloff above.

### Environmental Shapes

- Jagged rock formations
- Smooth pressure-eroded stone
- Coral ruins with geometric patterns
- Massive industrial structures anchored to the seabed

These shapes ship two ways, both under the texture-not-information law above. The
ground itself carries them as baked relief — a vent field reads as broken ground
because the detail field says so. Standing *on* the ground, they are **instanced
environment props**: real low-poly meshes (kelp clusters, vent chimneys, ruin
blocks, crags) from the environment branch of the pipeline of record
([graphics-standards.md](graphics-standards.md)), scattered deterministically from
the terrain grid the server already published. Props are dressing for what a cell
already declares — a kelp cluster stands only in kelp, a crag only against rock —
so they never *add* information, and they obey the same silence: desaturated,
darker than any contact, lit only within the world-light families.

**Props gather into places.** A cell that rolls its props alone stands them wherever its
250 m allow, and a map of them is an even sprinkle in which no spot is worth remembering.
So each block of five cells by five has one heart, where four of its cells meet, and two
thirds of what the block would stand gather round it: a vent field is three or four
stacks and their basalt within about 125 m, with bare plates to the next one. The rest stand
alone between. The count on the map is about the one the densities gave, and a heart is the
block's own, so ground that falls in still moves only what stood on it. One layout serves
every map, picked so that each skirmish seat opens on some lit ground and its buildings stand
clear of the props
([#2373](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2373)). Kelp gathers
in the beds a map marks before it gathers anywhere else, since a bed is the kelp that
drags, hides and pays ([systems-flora.md](systems-flora.md) §1). At High the forest between
them stands its own single plants, each with its own light, and a grove's few lit plants
carry the light of the ones they stand for. A wall or a shelf's rim grows its kelp on its
level part and never on its cliff. The owner took the places, and a marked bed's groves with
them, on 26 December 2026 on the named GPU's frames, with the glow their plants gather in the
water held to one and a half of them.

**A garden stands in lines**
([#2381](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2381)). Its kelp was
planted. The Commune's plateaus have farm rows between their columns
([habitats.md](habitats.md) §2), and the Furrow is "a green terrace on bare rock, lit from
its own pigment, one furrow wide" ([mission-deep-furrow.md](mission-deep-furrow.md) §1):
one strip of sown floor, its kelp in lines along it. So a map may be named a garden
([graphics-standards.md](graphics-standards.md) gate 1), and each of its kelp cells then
stands three plants down its middle, north to south, every one with its own light, and the
line runs on into the next cell. The light is `flora-biolight`, as any kelp's is.
`#8FE36B`, which the plateaus mark their rows in, is the Commune's own ink, and the
world's light wears nobody's ("Two layers, two laws", limit 3). The Furrow and the Kell
Shoulder are the two. Marr Plateau's gardens are beds its map marks, and stand as beds. A
cell answers for itself, so a furrow a mission sows stands its kelp as it turns. Five
forms were written. **A grove**, as a bed has, says a hull is gripped there, and none is.
**One row** down the whole strip leaves most of a tended terrace bare. **A lit trail on
the ground** between the plants needs a token of its own first. **Lines lit one plant in
three**, as a grove is, set the lights as far apart down a line as between two, and read
as a lattice of lamps. **Lines lit all along** is taken: the owner named it on 26 December
2026, beside one row, one light in three and the garden as it was
([issue-2381](screenshots/issue-2381/README.md)), and took it that day on the named GPU's
frames, its glow held as a grove's is. The owner had the crater's wild forest broken out of
its rows
([#1773](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1773)), because rows
say that somebody planted them; here somebody did.

**A reef grows at a kelp wall's foot**
([#2368](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2368)). The Kelp
Labyrinth's walls stand 1,100 and 1,350 m over its corridors, with kelp along their tops and
nothing on their faces, so 77 % of the view down a corridor was under 2 % light. The owner
took the walls on 26 December 2026 with some light on those faces, from something at their
foot. So at High living coral grows there. Where an open cell no deeper than 1,800 m lies
against Kelp Forest that stands 1,000 m or more over it, one cell in two along the wall
carries a colony: four to nine growths, the largest at its heart, just up the slope from its
foot, each leaning with the ground it stands on. The tips of each glow in the water by it, and
the colony as a whole throws one wide light up the face, so a lit stretch of wall follows a
dark one and the light has a source that a player can find. An own hull takes that light as it
takes any source's, on the faces turned to it
([A hull beside a source](#a-hull-beside-a-source)). The tips' glows are held among
themselves, apart from the plants' on the wall's top. It is the growth the Coral Ruins
and the kelp stand already, in their `flora-biolight`
([style-neon-noir.md](style-neon-noir.md#world-light--the-terrain-carve-outs)). Coral is what
that ground can wear without saying something false. **Kelp** says that the water round it
slows and hides a hull, and down there it does neither. **A vent, a crystal or a lamp** says
heat, a field or people. **An animal's** light reaches no ground. A wall whose foot lies
deeper than 1,800 m keeps its dark, which is the Abyssal's, save on worn ground, whose rule is
below. The rule names no map, and the
Labyrinth is the one shipped map with such walls. The owner took it as built on 27 December
2026, on the named GPU's frames, over the same colonies a third brighter and over a smaller
one on every cell ([issue-2368](screenshots/issue-2368/reef/README.md)). So what this
paragraph says of where a colony stands and how many growths it has is SPEC. The light's
numbers are SPEC too: the table below and `HIGH_GRAPHICS.WALL_REEF`
(`packages/shared/src/constants.ts`) say the same thing, and
`packages/frontend/test/highSpec.test.ts` holds them together. How a colony's growths stand
to one another, the rest of `REEF` in `packages/frontend/src/game/wallReef.ts`, stays TUNABLE.

| What | Constant | Value |
| --- | --- | --- |
| The light level ground takes directly under a colony of size 1, which has seven growths; under a plant it is 4 | `WALL_REEF.POWER` | 12 |
| How far that light reaches, metres | `WALL_REEF.RADIUS_M` | 320 |
| How high over the ground it stands, which is how wide its pool is, metres | `WALL_REEF.HEIGHT_M` | 110 |
| How high over the colony's heart a hull takes it from, metres | `WALL_REEF.STANDS_M` | 45 |
| How far a growth's own glow reaches in the water, at a scale of 1, metres | `WALL_REEF.TIP_RADIUS_M` | 26 |
| How far off the slope that glow stands, at a scale of 1, metres | `WALL_REEF.TIP_UP_M` | 9.5 |

Those frames had the plain slope, which climbs from the middle of the foot's cell, and "just up
the slope from its foot" above is SPEC for that ground. Since
[#2417](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2417) the Labyrinth's faces
at High are steep scarps that wander ([map-visuals.md](map-visuals.md) §4, its clause), too
steep to seat a growth on. There a colony stands on the level at the drawn foot instead: its
heart 10 to 30 m out from it, and its growths along the wall's own line. How many colonies and
growths there are, which walls carry one and the light each throws are unchanged. Nothing
loose stands on such a face either: a prop scattered onto drawn ground over 35 degrees stands on
the nearest level of its own cell, clear of the cell's edge, and a seated stone takes its
scour with it. Both are SPEC since the owner accepted that ground on 27 December 2026.

**On worn ground the floor says what lights a wall**
([#2455](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2455)). The Ventfront
Divide's cliffs, worn since #2449, rise from floors at 2,600 and 2,900 m. That is too deep for the
rule above, so at High they stood near black and their ribs hardly showed. On 28 December 2026 the
owner was shown four ways, in a software rasteriser's frames
([issue-2455](screenshots/issue-2455/README.md)). **Nothing** leaves them black. **Coral at every
foot** lights the trenches too, the darkest ground the map has. **Vents along the rift alone**
leave every other cliff black. **Vents along the rift, coral in the gaps and dark trenches** is
what the owner named, and accepted as built the same day, on the named GPU's frames
([#2459](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2459)). So it is SPEC. On a map
drawn worn ([map-visuals.md](map-visuals.md) §4) the ground at a wall's foot says by its own kind,
at any depth, what stands on it:

- **On a Thermal Vein, vents**, two to five chimneys to a group. The Labyrinth could not wear one
  without saying something false. This ground is hot, so here a vent says what is so.
- **On Open Water, living coral**, a colony as above.
- **In an Abyssal Trench, nothing**, and nothing on any other ground. The Abyssal keeps its dark
  where the Abyssal is.

A wall here is Kelp Forest or Coral Ruins that stands 1,000 m or more over the cell at its foot.
Which cells carry a group, how it is laid out and the one wide light it throws up the face are the
reef's, and vents throw theirs in `vent-ember`. Each chimney stands plumb and breathes its smoke, as
every chimney does. All of it stands on the level at the drawn foot, and where two walls meet in a
corner, in front of both. The Labyrinth keeps its 71 colonies, since its corridors are Open Water,
and its trench keeps its dark.

What people left stands
beside a place's light, one of each story to a quarter of the chart
([environments.md](environments.md) "Where they stand"). Sorrowgate is the
exception and keeps an even scatter: its frames were accepted on it.

A public landmark
is the one prop a map places by name rather than by cell
([graphics-standards.md](graphics-standards.md#1-model-backed-or-deliberately-procedural--no-third-path)
gate 1), and it keeps the same silence. Its licensed lamp pools are the one exception,
held under the flight's own lamps
([style-neon-noir.md](style-neon-noir.md#the-arch-studys-licence)). Where kelp
slows and hides a hull ([environments.md](environments.md)), the props are what
the player sees; the cell grid stays what the simulation reads.

## Faction Art Styles

Each faction has a full visual identity sheet (silhouette language, materials, palette, FX, UI, environmental presence, doctrine) in [factions.md](factions.md). Reference palette:

| Faction | Shapes | Palette | Silhouette |
| --- | --- | --- | --- |
| Bathyarch Consortium | Boxy, riveted, over-engineered rectangles and cylinders | `#F2B233` hazard amber · `#8C8378` iron grey · `#3D2B1F` oxide brown · `#0E1418` hull black · `#9F5914` rust ([on its plate alone](#the-consortiums-coats)) | Heavy, slow, angular — visibly patchworked repairs |
| Pelagia Commune | Organic, curved, asymmetric in detail — leaves, seed-pods, swimming things | `#1FA67A` algae teal · `#8FE36B` bioluminescent green · `#E8F0A3` spore pale · `#0B241E` deep chlorophyll | Sleek, stealthy — bioluminescence pulses with unit health |
| Abyssal Directorate | Spiked, insectoid, chitinous — crustacean, segmented, many-limbed | `#7A1B2E` abyssal red · `#2D1B3D` bruise violet · `#0A0710` trench black · `#C2465E` biolight crimson | Grown yet disciplined — organic forms in rigid formation |
| Hadron Knights | Symmetrical, blade-like, crystalline — instruments and blades | `#8B5CF6` resonance violet · `#E6E9F2` alloy white · `#3B2E5A` shadow indigo · `#C9A6FF` crystal glow | Elite, precise, ground to an edge — the only faction whose symmetry is exact |

This is the standard palette. Three substitutions ship beside it — deuteranopia, protanopia and tritanopia ([ui-ux.md](ui-ux.md) §11) — and their faction rows are tabled in [style-neon-noir.md](style-neon-noir.md). They replace hue only: the shape language, the [silhouette law](factions.md#silhouette-law) and the faction glyphs above are what identity actually rests on, which is why the hue is free to move.

## Concept Art — Pressure Cartography

Five survey plates establish the visual language: **the discipline of measuring things that resist measurement.** Two presentation plates extend it into the neon-noir register that governs key art and the command UI (see [style-neon-noir.md](style-neon-noir.md)).

| Plate | Subject |
| --- | --- |
| [I — Depth Strata](concept-art/plate-01-depth-strata.png) | Vertical cross-section, propagation field, the Mouth |
| [II — Four Powers](concept-art/plate-02-four-powers.png) | Shape language, palettes, silhouettes, signature doctrine |
| [III — The Echo Layer](concept-art/plate-03-echo-layer.png) | Resolution tiers and the cost of the ping |
| [IV — The Mouth](concept-art/plate-04-the-mouth.png) | Concentric banding, return anomaly, unresolved |
| [V — Submarine Classes](concept-art/plate-05-submarine-classes.png) | Neon-noir key art: hull line-up surfaced at night, magenta/cyan signage |
| [VI — Build Menu UI](concept-art/plate-06-build-menu-ui.jpg) | Neon-noir command panel mock: glass cards, magenta bevels, cyan headers |
| [VII — The Pelagion Rift](concept-art/plate-07-rift-chart.png) | Survey chart of the whole Rift: the Lid, the named places, the Mouth ([world-map.md](world-map.md)). SVG source alongside |

## Hull portraits — the roster photographed

The plates above are *drawn*. These are **rendered**: each approved hull model
photographed in the water its navy lives in, by
`node tools/hull-renders/render.mjs`, which writes into
[concept-art/renders/](concept-art/renders). One hull, a three-quarter hero
angle, a displaced seabed, the biome's own environment props, and the rig this
doc's [Lighting](#lighting) section and
[style-neon-noir.md](style-neon-noir.md) describe — key, faction rim, fill —
with no bloom of its own. Since
[#1015](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1015) the frame is the
conn view's: each material tone-maps itself, lamps and lit props add their glow after the
curve, and the lamp halo spreads the lamps' light.

Everything about a portrait is transcribed rather than invented. The dressing
is each navy's biome and licensed world light; the accent is its neon signal;
the lamps burn as the conn view draws a hull at its idle SIG, in the navy's glow ink at
the strength the model was approved at, held at gate 3's lamp core, and the halo
("Lamp halo — SPEC", "Hull portraits") spreads them as loud as that SIG is: a Cruiser at
SIG 55 carries one, and a Chorister at 16 none. What the renderer adds is the seabed and
the water, because a portrait needs a floor and a volume and neither is in the
model.

| Navy | Water | What the frame carries |
| --- | --- | --- |
| [Bathyarch Consortium](concept-art/renders/cruiser-bathyarch.png) | Thermal Vein | Sodium work-lamps over basalt, ember at a vent mouth |
| [Pelagia Commune](concept-art/renders/abyssal-submersible-pelagia.png) | Kelp Forest | Biolight seams in forty-metre kelp |
| [Abyssal Directorate](concept-art/renders/cruiser-directorate.png) | Abyssal Trench | A crimson band along the back over rows of crimson points, a crimson strip under the keel, and no world light at all |
| [Hadron Knights](concept-art/renders/cruiser-hadron.png) | Resonance Field | Razor-thin violet on blade hulls, lit crystal underfoot |

These are presentation artifacts, not evidence. A model is approved by the
hull-intake bake and by `tools/hull-models/check.mjs`, both of which measure;
a portrait flatters, which is its job and its disqualification. Nothing in
[graphics-standards.md](graphics-standards.md) is settled by one.

## Unit Art Direction

3D concept models of the roster are generated from the prompt kit in
[asset-prompts-3d.md](asset-prompts-3d.md), which transcribes the silhouette and glow
law below into copy-paste prompts — change this doc first, then the kit.

### Rendering Target

The presentation target is **detailed sprite art** in the classic RTS mould — rendered
hulls with rim light, running lights, cavitation trails, and animated bases — not
abstract markers. The prototype's own-force rendering is now there in still form: units
*and* completed structures render as lit, textured sprites baked at load time. Anything
with an approved 3D model in `concept-art/models/` — unit or structure — bakes from
maps rendered offline from that model (mask, heightfield, and light placement are the
designed geometry's own — see `tools/hull-maps/`), recoloured per faction. Anything
without one falls back to a procedural stand-in: units to a pressure-hull heightfield
guessed from the outline and clad in the plating of
[Plate V — Submarine Classes](concept-art/plate-05-submarine-classes.png), structures
to slab-and-landmark architecture (the Bastion's dome, the Refinery's silo rank, the
Foundry's recessed launch bay, the turret's mount and barrel). Everything is lit per
pixel with rim light and glow marks in the faction's colours. Vector primitives remain in three deliberate places: the fallback while the art
decodes, every enemy contact the law below still caps at a flat mark — every tier
below Track, and a Tier-4 creature's dots or ordnance's disc, live or ghosted — and
**construction sites** — a half-built structure is schematic on purpose, and reads as
scaffolding until it is commissioned. Cavitation trails run behind the player's own
torpedoes in the conn view ("Own ordnance is geometry too", below), and behind the
player's own moving hulls (#1508). A hull sheds bubbles at its stern as it travels, five
metres apart at the closest zoom and wider as the far-zoom scale grows, and never more than
twelve alive at once, so a fast hull's bubbles spread out. Each stays where it was shed,
climbing and fading, so a turn leaves a curve.
The wake is its live SIG on gate 3's curve, full at the red stop of 65: long and bright for
a hull pushing hard, short and faint for one running silent, and none for a hull holding
still or with its engine cut. Reduced motion keeps the bubbles and stops their climb. It states how
loud the hull is and nothing more, so an enemy hull never has one: below Tier 4 it is
never geometry in the conn view, and a Tier-4 payload carries no SIG to size a wake by. Animated bases are still to come.

An own harvester working a node stirs a silt plume at its keel (#1512). It plumes while its
cargo rises between two own snapshots, which is the dredge biting, and its size is the
throttle's SIG against Overburden's: a harder dredge is louder, so its cloud is wider,
higher and denser. Each mote lifts straight up and settles back on the same line, so the
plume never drifts sideways ([map-visuals.md](map-visuals.md) §8). Silt wears no faction
glow: it is a dim sediment fleck. A struck dredge never plumes. Reduced motion draws each
dredging harvester one fixed cloud, sized by strength as the moving plume is, at constant
brightness.

### The Asymmetric Fidelity Law

Detail is something you *own*, never something you are shown. The player's base and
force render at full fidelity — lit, animated, alive. The enemy renders **only at the
fidelity their detection earned** — no more, and since #834, #1531 and #1539 no less: a
Tier-1 return is a smudge, a Tier-2 a blurred blob, a Tier-3 a classified disc, and a
Tier-4 track its own roster model in the conn view, a hull sailing as an own hull does and
a structure standing as an own structure does.
[systems-echo.md](systems-echo.md) §4 calls Tier 4 "full resolution: exact unit, health,
facing" and means it. The art side used to cap that tier at a flat silhouette, then at a
sprite in the overlay; both were one rule too many.

**The rule that stays is information safety.** The server attaches `kind` and `faction` no
earlier than Tier 3 and `heading` no earlier than Tier 4, so a renderer reaching for a hull
below Track has nothing real to reach for. The conn view's old cap was a *budget* instead:
gate 6 of [graphics-standards.md](graphics-standards.md) spends its draw calls on the own
force. A live track costs that budget its template's batch, one draw per material however
many tracks share it, and only while the Echo Layer holds it at four times threshold or a
ping. A cruising hull reaches that against a HYD-50 listener at 0.9 to 1.3 km, outside the
400 to 900 m weapon ranges, so the enemy you fight is a model before the first shot lands;
a hull running silent can close unresolved, which is the ambush the Echo Layer exists for.
A structure reaches Tier 4 the same way, and a refinery's sustained 55 to 75 SIG carries
it further than most hulls.

The model takes nothing a track did not earn. It sits where the last return put it and
moves only when the next one does, with no glide between them. Its lamps hold at their
intake-approved rest, because a Tier-4 payload carries no SIG and glow is loudness. It is
drawn at true metres, without the far-zoom readability factor that is ink about an own
entity. A structure
track stands unrotated on its depth, and always as the finished model: the payload carries
no build progress, so a site at Tier 4 shows the building it will be rather than the
scaffold it is.

**A track is a return, not a window.** It decays on the same twenty-second ghost clock
every other contact does, and the model is drawn only while the track is *live*, because
a lit hull sitting on a last-known position claims a present tense the Echo Layer never
granted ([ui-ux.md](ui-ux.md) §4). The moment a hull or structure track ghosts it shows
nothing in the world view; the scopes keep its last-known place on the ghost clock. No
flat outline rings a track, live or ghosted: a 2D stroke on the overlay reads off the
model it rings once the camera is low, and the owner took it out on 28 November 2026
(#1993).

A fully-lit battlefield where both sides gleam would still be a lie the renderer tells
against the Echo Layer. What buys the enemy's gleam is a live Tier-4 track: four times threshold,
or a ping and the 2,400 m of self-reveal it costs. The contrast between the rich home base
and the black ocean past the sonar line is where the dread lives, and past the sonar line
is still black.

### Silhouette Rules

- Every faction must be recognizable at a glance, with the colour taken away: each navy's plan
  rule and its bands are [factions.md](factions.md#silhouette-law)'s Silhouette law
- Exaggerated shapes for readability
- RTS readability > realism
- Strong rim lighting

### Animation Style

- Sub movement: slow acceleration, cavitation trails
- Drones: quick darting motions
- Siege subs: heavy recoil animations
- Bio-units: pulsing, undulating movement

### FX Language

- **Pressure weapons:** shockwaves, distortion rings
- **Sonic disruptors:** vibrating air bubbles
- **Thermal lances:** molten particle beams
- **Organic torpedoes:** glowing spores

## Building & Base Art Direction

### Construction Style

- Modular pieces that snap together
- Pressure domes with visible reinforcement
- Pipes, ballast tanks, external wiring
- Faction-specific architecture language

### Base Identity

- Bathyarch: industrial rigs, cranes, mining drills
- Pelagia: coral towers, algae farms, bio-reactors
- Abyssal: trench fortresses, chitin walls
- Hadron: magnetic pylons, resonance towers

## UI Direction

The interface register is **neon-noir** — tokens, glow rules, and the panel
anatomy live in [style-neon-noir.md](style-neon-noir.md), which is the source
of every chrome colour in the frontend.

### Style

- Transparent glass panels. A panel is liquid glass, on the HUD and in every menu: a lens
  that magnifies the water behind it and bends it across a clear rim, over a field frosted
  0.6 to 1.5 px and veiled at 18 %. A match's is tinted for its navy, and the port's for
  none ([style-neon-noir.md](style-neon-noir.md), "Navy dress").
- Soft blue holographic overlays
- Pressure gauge motifs
- Sonar-inspired minimap

### HUD Layout

Classic command layout, three bands:

- **Top bar** — stockpiles and the SIG meter, always visible. Resources read left to
  right; the player's own loudness is a first-class resource and sits beside them.
- **Bottom left** — the sonar scope (minimap). It renders *only what the player has
  earned*: own units and structures at full clarity, contacts at tier fidelity,
  nodule fields as chart data. Terrain is chart data too. Clicking it moves the camera.
- **Bottom centre** — the command panel, tabbed (Build / Units; later Upgrades and
  Special Abilities). Buttons carry cost and dim when unaffordable.
- **Bottom right** — the selected-entity panel: name, hull, SIG, and state (silent
  running, throttle, cargo, production queue), with the unit's command buttons.

On a narrow window the same bands compress: the scope shrinks, the info panel folds to a
status line, and the command panel keeps its full-size targets ([ui-ux.md](ui-ux.md) §11).

### Fonts

A navy's faces are its glass's ([ui-ux.md](ui-ux.md) §12.5). This list was the brief before
the HUD was drawn. A first set of faces, from the four material directions, was built and
not accepted (#2178), and the owner took the glass's faces on 20 December 2026 (#2182):

- Bathyarch: Oxanium, the *angular industrial* face asked for.
- Pelagia: Audiowide, wide and round, for *soft rounded*.
- Hadron: Bruno Ace SC, sharp small capitals with blade-cut joins. The brief asked for a
  sharp *serif*, and the serif was dropped: Cinzel, the sharp serif tried, read as old
  beside the other three.
- Abyssal: Saira Stencil One, a stencil for *blocky military*.

Every readout is in a tabular mono face in all four, and labels, a key's words and prose
in one body face for all four, Saira.

### UI FX

- Sonar pings
- Pressure warnings
- Cavitation distortion on damage

A hit on the player's own hull or structure (#1510) flashes that hull's lamps and throws a
short spray from it: bubbles in the faction glow climbing, pale hull fragments sinking.
Both scale with the share of hull the blow took, full at a fifth. The flash lifts gate 3's
lamp factor for about a third of a second, to twice its ceiling at full, since a hull under
fire is usually loud and already at the ceiling; the spray lives 1.2 s. On a Consortium hull gone
quiet the flash lights the paint as well, and no further than at rest (#2309). The
trigger is the server's `Damaged` self-event, and the size is the difference of two own
snapshots, so nothing unresolved is drawn. Reduced motion keeps the flash and drops the
spray.

A hull or a building of the player's own that is lost (#2259) is drawn about two seconds
more. Its
lamps jolt as a hit's do, for 0.14 s, then gutter out inside 1.5 s, holding a random share
of what is left, down to 15% of it by the end, for a fourteenth of a second at a time: a
dead hull makes no sound, and its lamps are its sound (gate 3). A hull keeps 0.6 of its
way at first, which the water takes at 0.8 a second, lists up to 0.6 rad to one side,
noses down 0.22 rad and sinks 1.1 of its drawn half-length, never under the ground. A
building stays where it stands, on its footing at whatever scale the camera draws it.
Either is whole for the first 30% of its 2.2 s and then thins away, by a hash and no
blend, so its cladding stays opaque where it is still drawn. A part that blends already, a
Spore Veil's haze or a Sounding Spire's shimmer, keeps its blend and its own faintness,
less what is gone. One bubble in the faction glow climbs off a wreck every 60 ms for the
first 80%. No hit's spray is thrown for a loss: the owner picked the hull going dark over
the spray, and the frames picked from show the trail alone. The trigger is the server's
`Lost` self-event, and the wreck starts where the entity was last drawn, so nothing
unresolved is drawn. It is a draw and no entity: nothing reads it, and it leaves no mark
on the chart, whose cross and log row are the record ([ui-ux.md](ui-ux.md) §5). A site, or
a hull still drawn as its flat sprite, has no model to keep and leaves at once:
the owner's call of 28 December 2026. Reduced motion keeps the jolt and holds the wreck
where it was: its lamps fall evenly and it thins away, with no gutter, list, sinking or
bubbles.

*Accepted as built on 28 December 2026, by the owner, on the named GPU's frames
([issue-2259/gpu](screenshots/issue-2259/gpu/README.md)).* The owner picked it that day
from a software rasteriser's mock-up of three options
([issue-2259](screenshots/issue-2259/README.md)). Every number above is SPEC, in
`hullWreck.ts`.

A live Tier-4 track whose hp falls between two readings (#1517) takes the same hit on the
chart, beside its sprite: a pale flash swelling as it fades and the same spray, bubbles in
the contact's colour and pale fragments, at the size the same blow on an own hull would
be. The player already reads that hp on the track's bar, so it reveals nothing. It fires
only between two live Tier-4 readings of one handle, never across a tier change or after
a ghost, and a ghost draws none. It stays on the chart even where the conn view draws
the track's model, since the blow is read from the bar the chart draws. Reduced motion
keeps the flash.

An own gun firing (#1511) throws a short flash from the hull or turret down the bearing it
fired on, white-hot cooling into the faction glow over about a third of a second, and a pressure
ring spreading flat from the muzzle for three quarters of one. A siege hull, the Furnace's
cutter and the Tocsin's bell, also kicks astern of that bearing by 12% of its drawn
half-length in 70 ms and settles over 650 ms: the "heavy recoil" above. The trigger is the
server's `Fired` self-event, which only the gun's owner receives. Its bearing points at the
point the owner was shown of the target, the spot a torpedo is aimed at
([systems-combat.md](systems-combat.md) §7), and only at Bearing or better. Below Bearing a
gun can be firing at a smudge or a ghost, so the event carries no bearing: a hull's flash
leaves along its own heading, and a turret's flashes all round with nothing to kick. Reduced
motion keeps the flash and drops the ring and the recoil.

An own mine or depth charge going off (#2512) is drawn as its whole blast, over eight
seconds. In the order they come:

- **The flash** is white for about a tenth of a second and then the faction glow. It lights
  the water round it, and the ground out to 460 m.
- **The front** runs out to the blast's own reach in 0.42 s, 200 m for a mine and 180 m for a
  charge, stands there for 0.45 s and goes out. It bends what is behind it and washes over the
  floor it meets. Depth is drawn at 0.22 of plan, so a front true to its reach is a low lens
  and not a ball. A charge's blast is that shape. A mine's is measured on the map, at
  every depth over it (`blast`, `packages/backend/src/sim/systems/ordnance.ts`), so its front
  says how far that goes in plan and never how high.
- **The gas** swells to a ball 30 m in radius, lit from within, falls in, swells again torn,
  falls in and tears apart. Each fall gives light back, most of it the faction's glow: about
  two thirds of the flash's at the first and a third at the second.
- **The column** is that gas climbing away, up to 100 drawn metres, as fine bubbles.
- **The silt** is thrown off the floor on every side at once, as clods that join into one low
  cloud by 2.2 s. It runs out, slows, hangs and settles: less of it the higher the blast stood
  over the floor. It thins out just past the blast's reach, and none lies past 1.3 of it, with
  depth at its true length: so none climbs a high wall beside it, or lies at the foot of a deep
  one. A floor gives its silt up once, so a blast over ground that another has just stirred
  throws less.

**It says how loud and how far, and nothing else.** Its light is its bang's SIG on gate 3's
curve, against a mine's 90: a charge's 85 burns at 0.70 of it, and either in a Spore Veil is
all but dark. The silt and the column are matter, and as much of them comes of a muffled bang
as of a loud one, in what light the water has. It never says what it hit. A torpedo's end
shows nothing, because its launcher is not told of it
([systems-combat.md](systems-combat.md) §5), and an enemy's blast is a contact, at the tier it
earned.

The trigger is the player's own ordnance. A spent mine or charge stays in its owner's
snapshot for those 0.6 s at its bang's SIG, which no live one reaches, in a Spore Veil or out
of it. In the conn view the piece gives way to its blast. Its mark on the chart stays for as
long as it is listed.

The flash, the front and the gas are light, added in the composite before the curve. The water
between takes its share of them, as of any light, so a blast across the map does not burn like
one beside the eye. The silt is matter in the water and shows by the light on it, as the arch's dust does
([sorrowgate-arch-study.md](sorrowgate-arch-study.md#the-dust-of-the-fall)). Every mark, ring
and lamp is drawn after both, so none is bent, covered or lit. The bubbles are drawn on the
canvas, as a launch's are. That the silt goes outward is an exception to the rule against
sideways motion in the water, by the owner's call ([map-visuals.md](map-visuals.md) §8).

No second holds more than three white flashes, however many mines go off in it
([ui-ux.md](ui-ux.md) §11). One that would be the fourth keeps its front, its gas, its column
and its silt, and a quarter of its glow. From near, that front and that glow are wide flashes of
their own, which nothing counts yet (#2678). Reduced motion keeps that quarter of the glow and
stands the front at its reach from the first, where it fades over 1.5 s: nothing runs,
swells, climbs or rolls.

*The look is in development.* The owner picked it on 30 December 2026 from a software
rasteriser's mock-up of three ([issue-2512](screenshots/issue-2512/README.md)), the third
with the second's bubbles, and has not seen it on the named GPU. Its flash and its front are the
third's, number for number, and its gas and its column the second's. The numbers to tune are in
`HIGH_GRAPHICS.BLAST`, all TUNABLE, and the shapes' own arithmetic is in `blastTime.ts`,
`blastLight.ts` and `blastMatter.ts`. A blast's reach, its SIG and how long it rings are
`ORDNANCE`'s, and not the look's to move.

### Echo Layer Requirements

The Echo Layer (see [systems-echo.md](systems-echo.md)) only works if it's readable at a glance:

- The minimap is a **sonar scope**, not a map — contacts render as returns with tier-appropriate fidelity
- The player's own Acoustic Signature is a permanent HUD element: a horizontal meter, always visible, colour-shifting amber → red
- Detection radius renders as a soft ring on the terrain — selected hulls, and loud ones,
  merged into one envelope where their reach overlaps
- Ping cost is previewed before commit — hovering the ping button shows the 2,400 m reveal radius in threat-red
- Audio mix is the primary channel: a Tier-1 contact should be *heard* before it is *seen* on the minimap

## Camera & Projection

This section is SPEC: `packages/frontend/src/game/PerspectiveView.ts` transcribes it. The
lineage is the classic-RTS oblique camera — Command & Conquer's ~45° dimetric sprites,
Warcraft III's ~55° locked 3D pitch — and since the August 2026 presentation revision
([three-layer-ocean.md](three-layer-ocean.md)) *Echoes* ships that camera itself: the
world is a perspective view over a sculpted, visible seabed, and the chart survives as
the instrument layer drawn over it.

### The conn view: a freely aimed perspective camera — SPEC

The world renders in perspective through a 40° vertical field of view, from a rig that is
a **focus point anywhere in the water column**, a yaw, a pitch and a dolly distance. Pan
slides the focus across the plan, a left + right drag or `Shift` + wheel raises and sinks it
through the column, where a click into open water then lands ([ui-ux.md](ui-ux.md) §9),
orbit turns and tilts the camera about it, and zoom dollies about the cursor. One camera
serves both canvases — the GL world and the Pixi mark layer project through it
(`EchoRenderer.setConn`) — so the two painters cannot disagree about where the water is.

**55° below horizontal, yaw to north, focus on the seabed is the *home* frame**, not the
only one: it is what every match opens on, what the Phase-1 screenshot comparison settled
against 45° and 62°, and what the `Home` key restores in a single press. Yaw is free and
continuous; pitch is free within **10°–88°**, and down to **−60°** from a focus off the seabed
([free-camera.md](free-camera.md) §4, "Looking up"); the focus clamps to the water column and
the eye clamps to **25 m of water** (TUNABLE) above the local floor, because a camera under
the seabed renders the inside of the terrain shell. Nothing else is clamped — the player
looking at a thing is not the player committing a hull to it, so none of the column's
costs are the camera's to pay.

The freedom is [free-camera.md](free-camera.md), which is also where the rule it replaced
— "no camera rotation, ever" — is retired with the account of where each of its four
protections went.

The projection change moved the old plan-view protections; it did not drop them:

- **Range rings stay honest by conforming, not by flattening.** This game is played in
  range rings — the 2,400 m ping reveal, detection radii — quoted as concrete metre
  figures the player reasons with. Rings are projected vertex by vertex onto the terrain
  and lie on it like paint, drawn through the same camera that draws the ground: equal
  metres read as the same water, even where the seabed climbs. A screen-space ellipse
  approximating the ring would be the lie the old plan view existed to prevent.
- **Symbols billboard; measurements conform.** Contact marks, bars, glyphs and selection
  rings face the screen and scale with the local pixels-per-metre — they are statements
  about the interface. Rings, hazard sites, residue stains and blocked ground lie on the
  terrain — they are statements about the water. The split is deliberate and load-bearing.
- **Depth is drawn, not implied.** Own hulls render at true depth with a plumb line and
  ground shadow; a hull's height above its own shadow *is* its depth. An own
  hull's shadow has its shape ([A hull's shadow on the ground](#a-hulls-shadow-on-the-ground)).
  Verticality keeps
  its luminance-and-fog language ("Reading the Sea Floor" above); the tilt supports it
  rather than competing with it. One look is the exception, at the owner's call (#1772):
  the development-only free-water study hangs no hull, structure, shot or track on a
  plumb and keeps their shadows, and its section scope carries the depth there
  ([free-water-slice.md](free-water-slice.md) §9, "Vertical command").
- **A structure stands on its depth.** A hull is a point in the water and hangs by its
  centre. A structure is built up from a footing: its model's ground, the y 0 it was
  authored standing on, sits at the depth it was built at, 600 m of Mid-Water, and the
  model rises from there; where the seabed is higher, it stands on the seabed. An anchor, a
  root or a slab authored under that line grips the floor wherever the floor meets it.
  Hung by its centre, a 133 m Refinery reached some 300 m of drawn depth under that point,
  because the view draws depth at 0.22 and models true, and on any floor shallower than
  about 900 m its lower half was underground (#955). The plumb runs from the footing to the
  seabed.
- **A hull beside a wall is drawn beside it**
  ([#2453](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2453)). The ground is
  drawn smooth between the cells, so a wall is drawn partly over the open water at its foot.
  A hull in that water used to be lifted to the drawn ground, onto a cliff's top at worst, and
  its ring stayed behind at its depth. Two ways were written. **Every wall drawn back into its
  own rock** redraws the walls the owner has accepted. **The hull drawn beside the wall** is the
  owner's pick of 28 December 2026, accepted as built the same day, on the named GPU's frames
  ([#2462](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2462)). So it is SPEC. What
  is in water that the ground is drawn more than 5 m over, as drawn and less its bumps, is drawn
  at its own depth, slid down the fall of the wall to the first clear water: a few tens of metres
  off as a rule and never over 240 m. It slides and is not thrown. For each metre it would be
  lifted it moves by 20 m at most, so a hull that dives past the lip of a cliff comes out from
  under it by the way.
  It holds on every map, and goes by the wall as it is drawn: the worn one on the two maps drawn
  worn.
  A hull in the ground itself is drawn in the water beside it too, accepted as built on
  29 December 2026 on [the GTX 1070's frames](screenshots/issue-2453/gpu/README.md#the-last-two-views), until the
  simulation has raised it out or it has sailed out. Two missions close rock over open water in
  play. Sorrowgate's arch falls, where this is the owner's pick of the same day
  ([sorrowgate-arch-study.md](sorrowgate-arch-study.md) §12), and a stage of Face Six goes
  ([mission-asset-recovery.md](mission-asset-recovery.md) §9). A vent's blast may throw one there
  too ([hazards.md](hazards.md) §1). What slides elsewhere can leap here: a hull that sails across
  the middle of the rock changes sides in one frame.
  What is *about* a hull goes with it: its ring and bars, its lamps and their beams, its wake,
  its plumb and its shadow. So do a contact that has earned its depth, the player's own shots,
  the marker of an order at its depth, and the ring that answers an order onto a hull. What
  *measures* the water stays at the hull's true place: the range rings, the scope and its
  section. No order, route or range reads the drawing. A hull still rises with the bumps of the
  ground it lies on, which on worn ground is the mesh as drawn, and a structure stands as above.
- **An unearned depth is drawn as a column, not as a height.** Below Tier 3 the server
  sends no depth at all, and a projection that picks one — even a stable, deliberately
  arbitrary one — draws a precision the tier never carried. So a contact with no earned
  depth is a soft vertical presence spanning the water it could be standing in at that
  plan position, Lid to seabed: nested ribbons, no taper, no hairline, the widest of them
  exactly the tier's own uncertainty radius. The screen says "somewhere in this water",
  which is what the Echo Layer said. Deep water therefore draws a *taller* claim than
  shallow, because it is one. The whole column is the click target, per the aim rule
  below.
- **What you click is what the simulation collides.** Selection and orders are resolved
  in screen space against drawn positions, through the same projection, with the old
  world-metre reach radii scaled to the local pixels-per-metre.

### Dimensionality is the roster models, lit by the law

Own hulls and structures render as the approved roster models
([asset-prompts-3d.md](asset-prompts-3d.md), hull-intake canonicalisation), lit by the
same rig the sprite bake transcribed: cold ambient, low oblique key, hard cyan rim. The
plan-view sprite bake (`packages/frontend/src/game/bake.ts`) survives as the loading
fallback and the sonar scope's language. Glow is loudness (gate 3): the model lamps swing
with live SIG, so a hull running silent goes dark instead of translucent. An enemy hull or
structure renders as a model only as a live Tier-4 track, under the Asymmetric Fidelity
Law above; below Track it never does, whatever the camera.

### Own ordnance is geometry too

The player's own torpedoes, mines, noisemakers and depth charges render in the conn view
as small instanced meshes (`packages/frontend/src/game/ordnanceLayer.ts`): a spindle with
a cavitation trail climbing behind it, a faceted mine, a lit canister, a falling can —
each on the plumb line and ground shadow every own entity carries, so a torpedo's depth
reads exactly as a hull's does. They are the player's own information, sent in full
(`OwnOrdnance`), so drawing them leaks nothing; the enemy's torpedo stays a contact,
resolved by the Echo Layer and drawn by the chart at the tier it earned. Glow encodes
loudness here as on a hull (gate 3): each lamp burns at the faction glow scaled by live
SIG on the spec curve, normalised to the noisemaker's 70 — a running torpedo (60) burns, a
noisemaker outshines it for its eight seconds, and an armed mine (2) is the near-black
[systems-combat.md](systems-combat.md) §6 describes, a listener rather than an emitter.
The chart annotates each shot in the own voice — a ring whose arc is the run a torpedo
has left, a diamond for a mine, a breathing ring for a noisemaker, a down-pointing tick
for a depth charge — and the scope carries an own-force dot for every one. A launch, the
loudest moment of a shot's life, throws a short burst of bubbles where the torpedo first
appears; they climb straight up and fade within a second and a half, and reduced motion
skips them. A mine or a charge going off is drawn as its blast ([UI FX](#ui-fx)).

### Far-zoom readability scale — SPEC

Hulls are 60–130 m long and the ground is kilometres wide, so a fleet drawn at true metre
scale is a scatter of specks the moment the dolly pulls back to survey distance. Gate 7 in
[graphics-standards.md](graphics-standards.md) judges readability *at every zoom the camera
allows*, and true scale fails it there. The answer is WC3's: **as the camera pulls back,
the fleet is drawn larger than the ground it stands on.**

One factor for the whole view, taken from the dolly distance alone:

```text
pxPerM = viewHeightPx / 2 / (tan(FOV / 2) · dollyDistanceM)
scale  = clamp(FLOOR_PX / (REFERENCE_HULL_M · pxPerM), 1, MAX_SCALE)
```

`REFERENCE_HULL_M` is the shortest hull **a yard builds**, derived from the unit table
rather than written down a second time — today the Chorister's 50 m. The exclusion is the
carrier wave's craft ([units.md](units.md), "The craft"): a Runner is 14 m, and measuring
the floor against it would hold the *whole fleet* at 1.5× true scale from a 700 m dolly
outward, trading away the "1 means true scale" promise below for the sake of a hull nobody
commands. A craft is drawn beside its carrier and read as part of it, which is what makes
that trade a bad one and not merely an expensive one. `FLOOR_PX` (**TUNABLE**, 26)
is the drawn length below which that hull stops reading as a silhouette; `MAX_SCALE`
(**TUNABLE**, 4) is where exaggeration stops, because a fleet drawn past it stops being a
fleet on a map and becomes a row of icons overlapping each other. On a 900 px-tall
viewport the factor leaves 1 at roughly a 2,850 m dolly and reaches the cap at 11,400 m.

What the rule is careful about:

- **At close zoom the factor is exactly 1.** Hulls, structures and terrain agree metre for
  metre, which is what the Phase-2 canonicalisation
  ([three-layer-ocean.md](three-layer-ocean.md)) exists to guarantee. The curve is clamped,
  not blended, so "1 means true scale" stays a fact rather than an approximation.
- **One factor, so proportion survives.** Hulls and structures take the same number. A
  per-hull pixel floor would grow a scout more than a cruiser and converge the roster on
  one apparent size at survey zoom — losing class-at-a-glance, which is the readability
  this rule exists to buy.
- **It is texture, not information.** The simulation, collision, range rings and aim reach
  never read it: a 2,400 m ring is still 2,400 m of water, and selection keeps its own
  140 m reach under an 18 px floor. The numbers are chosen together — wherever the scale is
  active the reference hull is pinned at 26 px, which is 13 px of half-hull, inside that
  floor — so a hull is never drawn larger than it can be clicked, and aim never has to know
  the scale exists.
- **Depth stays honest.** The plumb line is never scaled: its length *is* the hull's depth,
  and the hull's centre does not move, nor a structure's footing: a structure grows up from
  it. The ground shadow scales with the hull, because a
  shadow that stayed true-scale under an exaggerated hull would read as the wrong depth.
  Instrument ink drawn *about* a hull — selection ring, loudness ring, bars — scales with
  it, for the same reason a caption tracks its figure.

### Orbit, pitch and zoom — SPEC

- **The camera is freely aimed, and always one key from home.** Yaw and pitch are the
  player's, within the band above. What the old no-rotation rule protected is re-homed
  rather than dropped ([free-camera.md](free-camera.md) §5): the sonar scope stays
  north-up and its camera box — the view's true ground footprint, a trapezoid — rotates
  with the camera, so the instrument that always agreed with the viewport about north now
  *reports* the heading, with its far edge drawn heavier to say which way that is. `Home`
  restores north, 55° and the seabed in one press, which is the frame the old rule made
  permanent.
- **Zoom about the cursor** (wheel), taken from WC3 rather than C&C. The dolly
  band is TUNABLE and lives in `PerspectiveView.ts`; whatever the band, every gate in
  [graphics-standards.md](graphics-standards.md) is judged "at every zoom the camera
  allows" — and now at every **angle** it allows, which is the honest price of the
  freedom. UI scale is a separate control and never touches the world camera
  ([ui-ux.md](ui-ux.md) §11).
- **An atmosphere pass still may not rotate the projection.** The distinction is now
  load-bearing rather than incidental: the *player* may turn the camera, an *effect* may
  not. Sway stays translation only.
- **A mission's border is a fade in the world, not a vignette on the screen.** In the
  continuous-world pilot the exterior of the mission rectangle falls to darkness by plan
  distance — a smoothstep over 2,000 m, corners rounded, exactly 1 inside — whatever the eye
  is doing, and replaces the skirt there. The rim line stays, as chart ink. The HUD, own
  hulls, resolved contacts and survey cues never fade. [world-map.md](world-map.md) §7.4 owns the curve.

### Atmosphere rides on top, in screen space

The submarine feel — slight vignette, slow camera sway, fog layers for parallax, the ≤1 px
chromatic split at frame edges ([style-neon-noir.md](style-neon-noir.md)) — rides on top
of the world. The vignette and the split are post-work composited over it, in screen
space. The sway is the exception: it translates the shared camera rather than the
picture, because a picture shifted under the glass would need a second projection for
every mark drawn on it ([graphics-standards.md](graphics-standards.md) gate 8). Sway is
translation only. None of these effects may tilt, shear or rotate the projection: the
moment an atmosphere pass bends a range ring, it has crossed from mood into
misinformation.

The vignette and the sway are built
([#1003](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1003)), and neither is
a pass. The **vignette** is a radial gradient toward `abyss-void` on the conn view's host,
which the browser composites over the world canvas and under the HUD glass: clear inside
55% of the way to the corners, about 14% abyss at the middle of each edge, 40% at the
corners. It costs the conn view no draw call and sits outside its tone mapping, and the
HUD and every contact mark stay outside it by layer order. It does dim an own lamp near
the frame's edge: at 1440×900, by up to 35% in the top corners just under the resource
bar, and 22% in the bottom ones just above the command strip. Gate 3 holds as it does
through the water's fade with range: everything at one place on screen dims alike, so
lamps keep their order there, and the loudness collar on the glass keeps the reading
([ui-ux.md](ui-ux.md) §3.5). The **sway** moves the one camera after it is aimed, along
the camera's own right and up axes, so it can only translate: a heave of 0.3% of the
frame's height at the focus over 11 s, and a drift of 0.2% over 17 s. The overlay projects
through that camera, so a ring rides with the water it measures and a click resolves
through the camera the frame was drawn with. So the overlay re-projects on every frame of
the sway: its static layers key on a revision that bumps whenever the applied camera or the
viewport changes, and a swaying camera changes every frame. A heave that would dip the eye
under its clearance is lifted straight up, not re-aimed. Reduced motion holds the sway at
rest, because it carries nothing ([ui-ux.md](ui-ux.md) §11). A
camera held still keeps its revision, so a frame that moves nothing leaves the overlay's
static layers alone ([#1032](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1032)).
Both are TUNABLE: `packages/frontend/src/game/cameraSway.ts` holds the sway's numbers, and
the conn view's stylesheet holds the vignette's.

The **chromatic split** is the one of the three that is a pass
([#1003](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1003)). Near the frame's
rim the picture comes apart into two images at most a pixel apart: a magenta one pushed
outward from the frame's centre and a cyan one pulled in toward it. So a bright edge near the
rim takes a magenta fringe on its outer side and a cyan one on its inner side
([style-neon-noir.md](style-neon-noir.md), "Camera"). It needs the drawn frame as a
texture, so it runs after the canvas render and the lamp halo, inside the same GPU-timer
bracket, in two steps and with no composer:

1. **Copy.** One framebuffer blit copies the canvas colour, its 4× samples resolved, into an
   8-bit target the size of the drawing buffer. The canvas is already tone-mapped and
   encoded, so the copy is the frame as drawn, and nothing in the canvas pass moves.
2. **Split.** One full-screen draw reads the copy and writes onto the canvas. Red comes from
   the magenta image, green from the cyan, and blue from the brighter of the two. A flat
   colour is unchanged; only an edge splits.

Nothing splits inside the vignette's clear ellipse, 55% of the way to the corners: the draw
discards those pixels, so the middle of the frame keeps its samples untouched. Past it the
two images separate linearly with the distance, to **1 drawing-buffer pixel at the
corners** and 0.35 px at the middle of each edge, each image moving half of that along the
ray from the frame's centre. The bound is a drawing-buffer pixel at every pixel ratio, so
at 1.5 the split is two-thirds of a CSS pixel. It moves no colour across the frame, only
along that ray, and it adds light in one place: blue from the brighter image widens a bright
edge's blue by up to the separation.

It reaches only the world canvas. The HUD and every contact mark are on the glass above,
outside it by layer order, as they are outside the vignette. What the world canvas draws
splits with it, by at most that pixel: the ground, hulls, lamps and the halo, and the map
furniture drawn on the ground, such as the rim and the tunnel routes. The full-screen draw writes
clip-space positions itself and never reads the conn camera, so it tilts, shears and
rotates nothing (gate 8). It does not move, so reduced motion leaves it on. It is on
wherever its check passes: an 8-bit target the canvas can blit into, complete, and a copy
that raises no error. A display that fails it draws the frame without the split. A lost
context drops the target and a restored one re-runs the check. There is no player setting:
the owner decided on 4 October 2026 that a pixel at the corners needs none. A development
switch turns it off for captures. A hull portrait does not take it either, since the
portraits draw the halo through their own harness and the split belongs to the conn
view's world canvas. Both numbers are TUNABLE, in `packages/frontend/src/game/chromaticSplit.ts`,
and the separation may only fall: 1 px is style-neon-noir's bound. Gate 6 allocates the
copy and the draw ([graphics-standards.md](graphics-standards.md), "Chromatic split").

## Atmosphere & Mood

### Key Mood Words

Claustrophobic, industrial, oppressive, bioluminescent, cold, metallic, alien.

### Camera & Composition

The projection itself is SPEC — see [Camera & Projection](#camera--projection) above.
Within it:

- Slight vignette to simulate depth
- Slow camera sway (submarine feel) — translation only, per the projection rules
- A barely visible magenta/cyan split, at most 1 px, at the frame's edges — see
  [Atmosphere rides on top](#atmosphere-rides-on-top-in-screen-space)
- The water itself is a rendered medium rather than a parallax layer — see
  [Reading the Water](#reading-the-water) above, which is where the old "fog layers for
  parallax depth" line went and why it is not a *layer*

## Cutscene & Narrative Art Direction

### Style

- 2D animated panels with parallax
- Heavy shadows
- Minimal color
- Strong silhouettes

### Mood

- Political tension
- Resource scarcity
- Environmental collapse
- Faction propaganda

## Related

- [three-layer-ocean.md](three-layer-ocean.md) — the presentation revision the camera spec above transcribes, phase by phase
- [free-camera.md](free-camera.md) — the revision that freed that camera's yaw, pitch and focus, and retired the no-rotation rule
- [graphics-standards.md](graphics-standards.md) — the acceptance bar that enforces this direction
- [factions.md](factions.md) — full faction visual identity sheets
- [style-neon-noir.md](style-neon-noir.md) — presentation-layer palette tokens and glow rules
- [asset-prompts-3d.md](asset-prompts-3d.md) — prompt kit that transcribes this doc for 3D model generation
- [ui-ux.md](ui-ux.md) — the Echo Layer HUD this direction serves
- [habitats-art-brief.md](habitats-art-brief.md) — the inhabited places as art briefs: what is beautiful about each, and how it appears inside these rules
- [map-visuals.md](map-visuals.md) — the map revision: survey ink on the seabed, the loudness ladder every layer sits on, and stipple life in the water
