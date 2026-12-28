# 3D Asset Prompt Kit — Units, Structures & Environment

*(Copy-paste prompts for generating style-consistent 3D models of the prototype roster
and the environment prop set in Claude Design — claude.ai/design, "3D object" mode. This
doc transcribes the visual law already set in [art-direction.md](art-direction.md),
[factions.md](factions.md) and [style-neon-noir.md](style-neon-noir.md); if a prompt
here disagrees with those docs, the prompt is the bug.)*

## What these models are for

Approved models in `docs/concept-art/models/` are shipped game assets now: the conn view
loads roster GLBs at runtime for the player's *own* force, and the offline bake renders
their sprite maps for the loading fallback and the sonar scope (the pipeline of record in
[graphics-standards.md](graphics-standards.md)). Environment models from Block 4 ship as
instanced world meshes through the same pipeline's environment branch. So a model
generated from this kit is:

1. **A canonical concept reference** — the first style-correct look at the thing, and
2. **The shipped geometry**, once it clears hull-intake and review.

Nothing here weakens the Asymmetric Fidelity Law: full-detail unit and structure models
describe *own-force* rendering only, and no prompt in this kit generates fauna — animals
are contacts, drawn at earned fidelity, never world meshes
([bestiary.md](bestiary.md) §3) — but for the eight public decorative bodies Block 4's
public-microfauna variant scopes under that section's own licence (#1711, #1777 for
the one large body, #1837 for the one drifting body, #1867 for the manta the High
graphics quality alone stands and #1858 for the comb jelly it stands under 400 m),
environment geometry that is no animal of the roster.

## Workflow rules

1. **Assemble every prompt as STYLE + FACTION + UNIT** — the three blocks below, pasted
   together. The STYLE block is the design system for this run; never generate without it.
2. **One Claude Design conversation per roster run.** Session context reinforces
   consistency; tell it "same series, same materials and lighting as the previous model"
   on every follow-up.
3. **One model for the whole run, and for this series it is Fable 5.2.** That holds
   whichever door a model comes through, and there are two. Every GLB approved in
   `docs/concept-art/models/` before the scout wave was authored under Opus 5; anything
   authored under Fable 5.1 is a new series, and the break is *deliberate* rather than an
   exception to the rule.

   **Fable 5.2 since 12 November 2026.** Fable 5.1 authored the series up to
   `env-rim-ray` (#1777) on 6 November. From 12 November shape work ran on Fable 5.2,
   because `hull-designer` named the `fable` alias, which follows the newest Fable. Its new
   models are `env-drift-jelly` (#1837) and `env-rim-manta` (#1867), the manta accepted
   by the owner on 24 November, `caisson-bathyarch`, rebuilt to its block on
   26 November (#1956), and `env-comb-jelly` (#1858), authored on 27 November. The owner kept the switch on 25 November 2026 (#1951)
   rather than make a second one back, and `hull-designer` now pins `claude-fable-5-2`,
   so a release cannot move the series unseen. A later Fable is a decision written here
   first.

   **#1977 only, on GPT Astra-6-2, by the owner's decision of 29 November
   2026.** The Broadside's and the Furnace's propellers meet only their own shrouds, and
   the fix is the one #1975 made to the Caisson: a ring that bears on the hull, and a hub
   run into what turns it through `propTunnel`'s `hub.x`. The owner gave it to GitHub
   Copilot's cloud agent on GPT Astra-6-2, as a trial of a second author on built hulls.
   It binds that issue and nothing else: the two `propTunnel` calls in
   `tools/hull-models/hulls/broadside.mjs` and `furnace.mjs`, any part a join needs to
   bear on, and the two GLBs they regenerate. A change past the joins is a stop, written
   in the pull request, and the issue goes back to `hull-designer`. The gates stay
   adversarial to the author, and one is moved by hand: Copilot's cloud agent is not
   documented to find `.claude/agents/`, so `hull-reviewer` runs from a Claude Code
   session on the pull request before the owner merges. `hull-intake`'s report,
   `contacts.mjs` and `npm run check:models` run as for any hull. Like #840's eight, the
   two are recorded as authored outside the model of record and answer to their blocks.
   A second hull on another model is a new decision, written here first.

   **#2002, the Gantry's propeller joins only.** On 30 November 2026 the owner chose
   GPT Astra-6-2 for `hull-designer` to seat the Gantry's two shrouds and hubs on the
   hull, as on #1977. The change is confined to the joins and their generated assets;
   `hull-reviewer` gates the result independently before merge. Fable 5.2 remains the
   author for other shape work.

   **Generated** — a prompt in the Claude Design picker, which is how the roster to date
   was made; in roster terms the move to Fable 5.1 lands from the scout wave on. Do not
   switch mid-series: a model switch is a second source of style drift, and that is the
   reason this note exists. The first hull generated under Fable 5.1 is iterated and
   approved as that series' reference (rule 4) — held against the approved Opus 5 models
   on the consistency checklist, so the break is a known quantity rather than a drift —
   before any other hull is batched. Nothing moves back and forth between the two pickers
   to match an older model: if a Fable 5.1 hull will not converge on the series look, the
   fix is the prompt or the reference, never the picker.

   **Built** — a script under `tools/hull-models/` composing its navy's shape vocabulary,
   run to produce the GLB, described in [graphics-standards.md](graphics-standards.md)
   § "Where the GLB comes from". The Derrick and the Responsory took this path, and #540
   is making it the path for everything, so it is the one a hull authored from here on
   should be expected to take. There is no picker, so the series reference does not gate
   it. A **port** — a script reproducing a model already approved — is not a series break
   at all: it matches its GLB part for part, `npm run check:models` fails on any drift,
   and that ties it to the old series harder than a consistency checklist could, so a
   shape decision taken inside a port is a bug rather than a judgement call. A **new**
   hull built this way is a series break like any other, and its script and its block
   below are one author's work (#540).

   Either way this is *shape*, which is what the `shape-work` label routes
   ([CONTRIBUTING.md](../CONTRIBUTING.md)), and either way the gates are unchanged and
   stay adversarial to whoever authored the model: `hull-intake`, the glow calibration,
   the screenshot review.
4. **Approve a reference unit first — on the generated path.** Generate one unit, iterate
   until it is right, declare it the series reference, then batch the rest. Fixing one
   model is cheaper than re-converging five diverged ones. A built hull has no batch to
   diverge and no picker to converge, so it answers to its block and to the round-trip
   check instead.
5. **Skip the "Design system" attachment.** That Claude Design feature carries UI tokens
   (typography, components); it does not steer 3D-object generation. For UI mockups it
   *is* the right tool — feed it [style-neon-noir.md](style-neon-noir.md).

## Glow encodes loudness

Neon-noir rule 3 ([style-neon-noir.md](style-neon-noir.md)): the brighter a hull burns,
the louder it is in the Echo Layer. Set each unit's glow from its idle/cruise SIG in
[units.md](units.md), and mention firing-burst light only as a transient:

| SIG band | Glow language for the prompt |
| --- | --- |
| 0–15 | "Nearly black; navigation marks only, barely visible" |
| 16–35 | "Dim accent-colour running lights along the hull line" |
| 36–60 | "Sustained glow from vents, sensor arrays and lit ports" |
| 61+ | "Burning bright; floodlit working surfaces, visible machinery light" |

**Where the light sits matters as much as how much of it there is**, and the 36–60 row is
where that first bit. "Lit ports" asks for exactly what the phrase says — a window in a
wall — and a window in a wall is a vertical face; the Consortium's Tender carries ten down
its workshop trunk, each boxed out from the wall under the trunk's shoulder so that it also
shows a top face. A UNIT block
is a description of a hull, not a light budget, and two renderers draw the hull:

- **The conn view draws the mesh**, at a 55° tilt, so a vertical face reads there too, and
  this is where most of a player's time is spent.
- **The chart's sprite bake is straight down**, so only unoccluded upward-facing area
  reaches it. A hull whose light budget is all vertical reads as unlit on the chart — the
  layer that tells a player how loud something is at a glance.

So write a UNIT block to name the light the **chart** reads first, and build every lamp it
names where the chart can see it. A lamp the chart cannot see is a light-audit warning
(`lightAudit` in `tools/hull-models/kit.mjs`), and a named lamp that cannot face up — a
keel run, a lamp sealed inside another part — is recorded in its script's header as a
residual audit line, with the reason. Every hull needs at least one unoccluded upward
emitter — a deck flood, a vent grille in the top plate, a lit hatch — whatever else it
carries.

A lamp also has to *rest on the hull*. The conn view draws the mesh, so a bud hung a metre
off a flank or a photophore standing half a metre over its plate is a light in the water,
and the same audit names every lit part more than 0.2 m from any other solid part of the
model. The kit's `seat` is the placement that answers it: the lamp on the nearest skin, or
on the plate straight under its station. A haze is not a surface — a part blended at
under half opacity neither hides a lamp from the chart nor holds one up.

### Searchlights a hull class throws

*Accepted with the High graphics quality's searchlight look on 20 December 2026, by the
owner, on the named GPU's frames of [issue-2185](screenshots/issue-2185/README.md)
([#2186](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2186)). The owner
decided on 24 November 2026 that a class's count is written here first, and on
18 December 2026 that every count is one for now. The counts are SPEC.*

At High an own hull throws one beam, from its bow lamp
([art-direction.md](art-direction.md#a-beam-from-each-lamp)). The count is written by the
glow band above, by idle SIG in [units.md](units.md), and is one in every band. A hull's
live SIG still sets how bright its beam burns, so no class throws one on Silent Running.

| Glow band, by idle SIG | Beams | Which | Classes |
| --- | --- | --- | --- |
| 0–15, nearly black | 1 | The bow lamp | Light Scout, Spinner, Precentor, Cantus, Drifter, Verger, Antiphon, Glider, Acolyte, Herald, Weaver, Blight, Lure, Reed, Bower, Rootstock |
| 16–35, dim running lights | 1 | The bow lamp | Corvette, Abyssal Submersible, Harvester, Chorister, Sower, Freighter, Beacon, Thurible, Lance, Tocsin, Succentor, Offertory |
| 36 and over, sustained glow and brighter | 1 | The bow lamp | Cruiser, Clarion, Tender, Bulwark, Dredge, Reciter, Broadside, Furnace, Caisson, Derrick, Responsory, Gantry |
| A carrier's craft, whatever its SIG | 1 | The bow lamp | Spark, Runner, Treble, Versicle |

Through 18 December 2026 the second band threw two beams, its bow lamp's and its mast
lamp's, and the third four, with a flood to port and to starboard. Those lamps stay in
the list below and are not thrown. A Harvester's bow lamp is its work lamp, and that beam
looks at the floor under the bow
([art-direction.md](art-direction.md#a-harvesters-work-light);
[#2197](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2197)).

A searchlight is a beam the world pass throws, and it starts at a lamp the model already
draws ([The lamp each beam starts at](#the-lamp-each-beam-starts-at)). No UNIT block
gains a lamp for it and no script builds one, but for the Harvester's work lamp, by the
owner's pick of 20 December 2026. The lamps a block names are the tactical
pass's, drawn at the strength gate 3 sets, and the light audit above reads those alone.
A new class takes its row by its idle SIG. `HIGH_GRAPHICS.LAMPS`
(`packages/shared/src/constants.ts`) holds the bands, and
`packages/frontend/test/searchlights.test.ts` holds this table to them, a class a cell.

#### The lamp each beam starts at

*Accepted with the High graphics quality's searchlight look on 20 December 2026, by the
owner, on the named GPU's frames of [issue-2185](screenshots/issue-2185/README.md)
([#2177](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2177)). The owner
sent #1845's frames back on 17 December 2026, since every cone began in open water
beside its hull, and decided the same day: each searchlight starts at a lamp the model
already draws, as a yard's work light starts at its fixture. A new fitting on each class
and a lamp head drawn at the old points were declined. The owner asked for this list
first.*

Each row names, for one committed model, the lit part a beam of each kind starts at, by
the name the model's script gives that part. **A hull throws from its bow lamp alone.** The
mast lamps and the floods are written and not thrown, since the owner's one beam a hull
is for now ([#2186](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2186)). A dash is a lamp the class was never given:
the counts this list was written to were one, two and four, by the bands above. `none` is
a lamp it was given and this model does not draw, and no beam of that kind could start
there ([art-direction.md](art-direction.md#a-beam-starts-at-a-drawn-lamp)).

The rows were chosen by eye from each model's lit parts and then counted, and the rules
below are what the rows do. [lit-parts.md](screenshots/issue-2177/lit-parts.md) lists
every lit part of every model beside its row, and counts each rule over the 62.

- **Exhaust is not a lamp.** An engine vent, a stack's throat, a drive's glow, a hopper's
  throat and an antenna's tip start no beam, and one lamp starts one beam. A lamp, in
  the rules below, is a lit part that is none of those.
- **The bow lamp is the foremost lamp the model draws**, with its forward face ahead of
  amidships. Three rows of the 61 take another, by more than a metre: the Consortium's
  Light Scout the dome on its keel line and not the pair 7 m ahead of it, and the
  Consortium's and the Directorate's Harvesters their work lamp, as all four do. Foremost is
  not the stem. On 28 of the 61 the beam leaves 10 m or more abaft it, 39 m on the
  Succentor, and on 14 it leaves 2 m or more off the keel line. A light drawn as a rank of
  points, as the Directorate's are since #2248, is one lamp, and its foremost point carries
  the name.
- **The mast lamp is the highest lamp the model draws** once the bow's is taken, to
  within a metre, and the foremost of those that stand that high. Three rows break that
  tie the other way, all the Directorate's: the Cruiser takes a dome and not the whisker's
  tip ahead of it, the Harvester its bow dome and not the lit bar over its mill, and the
  Submersible a rank whose own seat stands that high, not the after end of a lower rank.
  Highest is not the hull's back. On 14 of the 38 it stands under half way
  from the model's middle to its top, where a hull draws its light low: the Knights'
  Responsory's is the ridge of its array at mid-height. Sixteen stand abaft amidships,
  and the Directorate's Thurible's is a photophore 6 m to port, between two of its cells.
- **A flood** is a lit part on each flank, a mirrored pair where the model draws one;
  four of the 14 pairs are not mirrors. A model names both or neither: a hull lit to one
  side alone would read as a turn.

Two readings of the mast lamp were written. The call between them fell away on
18 December 2026, with the second beam: no mast lamp is thrown from now.
**The highest lamp the model draws** is what the list holds: 15 of them stand under half
way up. **The lamp its
row names, held to at least half way from the model's middle to its top, or none** holds
the mast lamp high on the hull. It takes the lamp from those 15: seven the
Directorate's, seven the Knights' and the Commune's Corvette.

Four cells read `none`, on three classes, all the Knights', whose hulls are lit by seams
and an emitter more than by lamps. One of the three throws no beam for it: the Light
Scout, which draws no bow lamp and whose class was given no mast lamp. The owner kept it
dark on 20 December 2026. The Light Scout draws no lit part
ahead of amidships. The Abyssal Submersible draws one lit part, its core seam, which the
bow beam takes. The Clarion's lit parts stand on its centreline and its horn, and none
on a flank, so its pair is two of the four. Giving any of them a lamp is a change to its
shape, which is `shape-work` and a call of the owner's.

A model that is rebuilt keeps the names its row uses, or moves its row in the same
change. `HULL_LAMP_PARTS` (`packages/frontend/src/game/hullLampSeats.ts`) holds the list.
`packages/frontend/test/hullLampSeats.test.mjs` holds it to this table, a cell a beam,
and every name to a lit part of its committed file that is no exhaust. It holds each bow
lamp ahead of amidships, each flood on its own flank, and each mast lamp to within a
metre of the highest its model draws.

| Navy | Class | Bow lamp | Mast lamp | Port flood | Starboard flood |
| --- | --- | --- | --- | --- | --- |
| Consortium | Light Scout | `nav_dome_mast` | — | — | — |
| Consortium | Corvette | `bowlight` | `mast_lamp` | — | — |
| Consortium | Cruiser | `tower_fwd_floodlight` | `mast_lamp` | `lightline_low_p` | `lightline_low_s` |
| Consortium | Abyssal Submersible | `nose-viewport` | `tower-dome-light` | — | — |
| Consortium | Harvester | `work_lamp` | `mast_lamp` | — | — |
| Consortium | Chorister | `bow_lamp` | `port_b` | — | — |
| Consortium | Tender | `weld_bay_f` | `roof_skylight` | `port_p4` | `weld_bay_a` |
| Consortium | Bulwark | `bow_lamp` | `sail_port_s3` | `flood_lamp_p4` | `flood_lamp_s4` |
| Consortium | Freighter | `bow_lamp` | `sail_port_s4` | — | — |
| Consortium | Beacon | `runlight_s0` | `mast_lamp` | — | — |
| Consortium | Broadside | `bow_lamp` | `sail_port_s2` | `hoop_lamp_p0` | `hoop_lamp_s0` |
| Consortium | Furnace | `bow_lamp` | `sail_port_s2` | `bank_lamp_p0` | `bank_lamp_s0` |
| Consortium | Caisson | `bow_lamp` | `sail_port_s1` | `flood_lamp_p0` | `flood_lamp_s0` |
| Consortium | Derrick | `crown_flood_0` | `sail_port_s1` | `work_flood_p1` | `work_flood_s1` |
| Consortium | Gantry | `bow_lamp` | `gantry_worklight` | `line_light_p` | `line_light_s` |
| Consortium | Spark | `bow_lamp` | — | — | — |
| Commune | Light Scout | `nav_bow` | — | — | — |
| Commune | Corvette | `bow_light` | `hullline_port_1` | — | — |
| Commune | Cruiser | `bow_light` | `hydrophone_mast_main_tip` | `lit_port_p1` | `lit_port_s1` |
| Commune | Abyssal Submersible | `rostrum_mark` | `photophore_1` | — | — |
| Commune | Harvester | `work_lamp` | `cargo_light` | — | — |
| Commune | Chorister | `photophore_p0` | `photophore_p1` | — | — |
| Commune | Spinner | `nav_bow` | — | — | — |
| Commune | Sower | `rib_vein_0` | `bud` | — | — |
| Commune | Drifter | `nav_bow` | — | — | — |
| Commune | Glider | `nav_bow` | — | — | — |
| Commune | Weaver | `nav_bow` | — | — | — |
| Commune | Blight | `nav_bow` | — | — | — |
| Commune | Reed | `nav_bow` | — | — | — |
| Commune | Bower | `nav_bow` | — | — | — |
| Commune | Rootstock | `nav_bow` | — | — | — |
| Commune | Runner | `nav_crown` | — | — | — |
| Directorate | Light Scout | `photophore_dome_head` | — | — | — |
| Directorate | Corvette | `photophore_s0` | `photophore_p0` | — | — |
| Directorate | Cruiser | `photophore_head` | `dome_s0` | `light_band_p` | `light_band_s` |
| Directorate | Abyssal Submersible | `photophore_head` | `photophore_s1` | — | — |
| Directorate | Harvester | `work_lamp` | `dome_bow` | — | — |
| Directorate | Chorister | `photophore_s3` | `photophore_s2` | — | — |
| Directorate | Precentor | `photophore_0` | — | — | — |
| Directorate | Dredge | `gullet` | `photophore_dorsal_4` | `photophore_p_21` | `photophore_s_22` |
| Directorate | Verger | `photophore_3` | — | — | — |
| Directorate | Acolyte | `photophore_s0` | — | — | — |
| Directorate | Thurible | `photophore_s0` | `photophore_p0` | — | — |
| Directorate | Lure | `photophore_s0` | — | — | — |
| Directorate | Succentor | `photophore_rim_s0` | `cradle_p0_sill` | — | — |
| Directorate | Treble | `photophore_p0` | — | — | — |
| Knights | Light Scout | none | — | — | — |
| Knights | Corvette | `seam_fore` | `seam_aft` | — | — |
| Knights | Cruiser | `crystal_spine_bow` | `mast_finial_s` | `port_2_p` | `port_2_s` |
| Knights | Abyssal Submersible | `core_seam` | none | — | — |
| Knights | Harvester | `work_lamp` | `seam_aft` | — | — |
| Knights | Chorister | `nav_bow` | `rail_seam` | — | — |
| Knights | Clarion | `emitter_core` | `horn_seam_1` | none | none |
| Knights | Cantus | `nav_bow` | — | — | — |
| Knights | Reciter | `muzzle` | `lance_rail` | `wing_lamp_p` | `wing_lamp_s` |
| Knights | Antiphon | `nav_bow` | — | — | — |
| Knights | Herald | `emitter_crystal` | — | — | — |
| Knights | Lance | `muzzle_collar` | `stern_mark` | — | — |
| Knights | Tocsin | `muzzle_collar` | `stern_mark` | — | — |
| Knights | Responsory | `emitter_core` | `array_ridge` | `nav_mark_p` | `nav_mark_s` |
| Knights | Offertory | `nav_bow` | `launch_sill_s` | — | — |
| Knights | Versicle | `emitter_crystal` | — | — | — |

## Block 1 — STYLE (every prompt starts with this)

```text
STYLE (use for every model in this series — "Echoes of the Abyss" unit roster):
Deep-sea RTS unit, a single 3D model on a near-black abyssal background
(#03080E). Dieselpunk-meets-abyssal-sci-fi: welded steel, pipes, ballast
tanks, pressure-scarred hulls. Lighting: one hard cyan rim light (#35E0FF),
soft volumetric fog, running lights in the faction accent colour; darkness is
the default — the model reads as a strong silhouette with neon edge
information, never a fully lit showroom shot. Exaggerated readable shapes
(RTS readability over realism), low-to-mid poly with crisp facets. Slight
top-down 3/4 camera, as seen in an RTS. No text, no logos, no water
surface — this vessel is deep underwater.
```

The 3/4 camera is a *generation pose* — it makes concept renders and review shots read
the way the game feels. The shipped projection is pure top-down plan view, with the
three-quarter effect painted by per-pixel relief lighting: see "Camera & Projection" in
[art-direction.md](art-direction.md).

## Block 2 — FACTION (pick one)

Palettes and silhouette law are quoted from [factions.md](factions.md). Each block's last
sentences carry its plan rule from that doc's [Silhouette law](factions.md#silhouette-law),
which holds the bands a measured plan is judged against.

```text
FACTION — Bathyarch Consortium: boxy, riveted, over-engineered rectangles
and cylinders; no curve unless a pressure vessel demanded it. Visibly
patchworked repairs, older armour showing through newer plate: plate of
three ages a clear step apart; rust running from every seam and rivet, aft
on a hull and down on a yard; worn yellow paint, chipped to the steel at its
edges, on whatever lifts, digs, opens or fires; an asset number stencilled
on the back and, on a hull, on both flanks; matte all over, lamp glass too,
so nothing on it mirrors a light. Palette: hazard amber #F2B233, iron grey
#8C8378, oxide brown #3D2B1F, hull black #0E1418. A submarine, never a
surface ship: a pressure hull with a sail on it, plant, stacks, a low
citadel and the fixed masts its UNIT block names allowed, but no flat deck
with a house standing on it. Symmetric as a machine is; a crane or sponson
off one side only where its job puts it.
```

```text
FACTION — Pelagia Commune: organic, curved, asymmetric in detail —
silhouettes read as leaves, seed-pods and swimming things. Grown
chitin-and-algae composite hull with growth rings and living bioluminescent
veins; nothing is painted. Bodies grow in dark bands, each climbing to a pale
lip; a growth ring is a thin line of bone, and a broad one a dark segment; a
fin that lies flat is a veined leaf with a pale rim, and a blade on edge is
all rim; matte all over, lamp glass too, so nothing on it mirrors a light.
Palette: algae teal #1FA67A, bioluminescent green #8FE36B, spore pale
#E8F0A3, deep chlorophyll #0B241E. In plan, one smooth body, or buds with
open stem between them, never a row of segments; a few large fins or leaves
trailing aft with open water between them and the body; no bristled edge;
symmetric as a fish is, paired fins at one station with one of the pair the
larger, and a stem's leaves alternating a side at a time.
```

```text
FACTION — Abyssal Directorate: spiked, insectoid, segmented crustacean forms
— symmetric in body, asymmetric in detail, and regimented. Chitinous shell
with red photophore biolights in asymmetric deep-sea patterns. Palette:
abyssal red #7A1B2E, bruise violet #2D1B3D, trench black #0A0710, biolight
crimson #C2465E. In plan, overlapping curved shell segments with a waist
between each, never boxes; on a hull each plate laps the next, flaring to a
pale lip, its after corners drawn out to points; paired claws, antennae or
planted limbs reaching ahead of the head with open water between them, one
claw the crusher and the larger; a rank of limbs down each flank, paired
across the keel and standing at least 4 m clear; photophores unpaired.
```

```text
FACTION — Hadron Knights: exact bilateral symmetry (the only faction whose
symmetry nothing breaks); blade-like, crystalline silhouettes — instruments
and blades. Pale alloy with violet resonance crystal, cut in flat facets:
matte all over, lamp glass too, with a thin pale line ground along each edge.
Heat-shimmer around active crystal. Palette: resonance violet #8B5CF6, alloy
white #E6E9F2, shadow indigo #3B2E5A, crystal glow #C9A6FF.
In plan, mirrored about the keel and drawn in straight edges; pale alloy is
the body and the crystal its accent; every hull carries an instrument (a
fork, a horn, a ring or a bar) beside its blade.
```

## Block 2b — the derived palette, and why it is not a palette

Block 2's four values a navy are the brief. Counted the way
`node tools/hull-models/finishes.mjs --hexes` counts them — every base colour and every
emissive on a model named for a navy, as sRGB hex, the environment props aside — the
approved models carry 48 distinct values between them, and 33 of those appear in no table
in this repository; the other fifteen are Block 2's tokens, every one of which appears but
abyssal red, which no model has worn since #2258.
That looks like a breach of gate 4 in [graphics-standards.md](graphics-standards.md) —
"never introduce an unlisted hex value" — and it is not one. The reason is worth stating once, because it
decides what a model author owes the palette and what they do not.

**A model's hue never reaches a pixel.** Gate 4 says so itself: dressing a model in a
faction's palette is a generation convenience, so its hue is "not shippable". Both
renderers act on that, and both discard it completely. The chart's sprite bake takes each
material's luminance and inks it in the owning faction's primary
(`bake.ts`), then flattens the emissive map to one alpha channel and paints the faction's
glow through it. The conn view does the same to the mesh (`rosterModels.ts`): every
material's colour is replaced by the faction primary's hue, every emissive by the
glow ink's. A Commune corvette authored in teal and a Directorate one authored in crimson
render through the same two lines of code.

So what an author picks for `algae_hull` is an authoring value, like a placeholder name in
code. What survives into the game is its **value**, twice over. The **ratio** between one
material and the next — the panel against the ridge, the ridge against the lamp base — is
what the recolour preserves and what a player reads as form. And a finish authored pale
wears less of the ink, which is what a player reads as metal, and is drawn brighter than
the rest, which is what a player reads as pale:
[Chroma falls as value rises](#chroma-falls-as-value-rises--spec-2151) and
[A pale finish stands over the register](#a-pale-finish-stands-over-the-register--spec-2158)
below. Its **saturation** survives too, since #2158: a finish authored grey wears less of
the ink than one of its value authored in a colour, which is what a player reads as plate
beside paint
([Grey plate wears less of the ink](#grey-plate-wears-less-of-the-ink--spec-2158)).
Its hue still does not.

That is the rule, and it is the whole rule:

1. **Derive freely, within the navy's language.** A dimmed alloy, a warmer vent, a
   near-black base for a lamp to sit on: all licensed, and none needs a token, because none
   of them ships as itself.
2. **Never rely on a derived hue being seen.** A part that only reads because it is a
   different colour from its neighbour will read as one flat colour in both renderers. If
   it must be distinguishable, separate it in *value*, not in hue. Value is also the one
   way a part says it is bare metal or pale growth: see the fade below. Grey is how it
   says plate: authored grey, it stays greyer than a neighbour authored in a colour that
   is not pale, in every navy's ink.
3. **One name, one value, across a navy.** This is the one that bites, and the only one the
   render can tell you got wrong. Two parts called `dull_steel` at two different values are
   two different greys after the recolour, on two hulls that a player sees side by side.

The registry below exists for rule 3 — so the next author copies rather than re-derives —
and for nothing else. It is not a palette table and nothing in it is a token.

### Chroma falls as value rises — SPEC (#2151)

Until #2151 every cladding wore its navy's ink whole, so a navy was one hue at several
values and nothing on it could read as metal. The owner sent the Knights' pale-alloy pass
(#2033) back for it on 13 December 2026: an alloy body drawn in `#8B5CF6` at the top of
the register is the most violet thing on the hull, where Block 2 has it the least. The
owner's decision that day holds for every navy: **a navy's brightest parts fade toward
neutral.** Both renderers transcribe it from one curve (`claddingInk.ts`).

- **A finish wears a share of the ink, and neutral for the rest**, mixed at one luminance,
  so the fade moves chroma and never the register the recolour sets.
- **The share falls as the finish's authored value rises.** At a base colour of 0.55
  linear luminance or under it is **0.70**. At 0.80 or over it is **0.20**. Between the
  two it eases from one to the other.
- **The value is the finish's own, not its rank on the hull.** The Directorate's
  brightest finish was its red, `chitin_red` at 0.051, on every hull until #2248 and on seven
  of its eight yards until #2258: a fade by rank would have greyed them. By its own value a
  name fades alike on every model, which is rule 3 again.
- **No strong colour is whole.** The owner's second remark, the same day: every navy's
  strong colours read too strong and somewhat artificial. The recolour lifts every navy to
  one register, and a dark ink lifted there is a colour its palette never held: the
  Directorate's wine `#7A1B2E` came out a signal red. So the share stops at 0.70.

What that does to the finishes the approved models carry:

| Share of ink | Finishes |
| --- | --- |
| 0.20 | The Knights' `satin_alloy` (0.815) |
| 0.70 | Every other cladding, by its value; a grey one wears less by its saturation ([below](#grey-plate-wears-less-of-the-ink--spec-2158)). The palest are the Commune's `growth_ridge` and `spore_pod` (0.539), the Consortium's `hazard_amber` (0.510), the Knights' `satin_table` (0.469), the Directorate's `horn_pale` (0.337), the Commune's `algae_membrane` (0.290), the Consortium's `iron_grey` (0.232) and the Knights' `satin_crystal` (0.198) |

0.55 sits just over `hazard_amber`, the palest finish authored in its navy's primary (the
four primaries sit at 0.510, 0.290, 0.198 and 0.051), so no navy's primary fades; 0.80 sits
just under the palest finish any navy carries, the Knights' alloy. A lamp is
not cladding: its light is the glow ink's at its approved strength, and nothing here
touches it. Its base is recoloured as cladding is, and one base sits between the two
numbers: the Veil's `spore_haze` at 0.618, a haze at 0.16 opacity with nothing under it,
wears 0.61.

Both renderers read the share off the finish. The mesh takes it off the material, but for the
Consortium's four under its coats, which are mixed
([their finish](#the-consortiums-hull-finish--spec-2296)). The
chart's sprite takes each pixel's off the **finish map**, which the map bake draws beside the
albedo: every material's base colour, without the navy's trim sheet. The sprite's value is
still the albedo's, so a sheet's plates and seams read on it and leave its ink where the
mesh's is (#2158). Until that map the sprite read its share off the albedo, where the sheet is
multiplied in: the Responsory's alloy wore 0.29 of the ink there on average, against 0.20 on
its mesh. The sprite stands until its model has decoded, and through a structure's
construction.

The owner accepted the look on 17 December 2026, at both qualities, on the named GPU's
frames of the Knights and of every navy
([#2151](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2151), [#2158](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2158);
[issue-2158/alloy](screenshots/issue-2158/alloy/README.md),
[issue-2158/grey](screenshots/issue-2158/grey/README.md)). Its four numbers are SPEC:
this table and `claddingInk.ts` say the same thing, and
`packages/frontend/test/claddingInk.test.ts` holds them together, as it holds the two
sections below.

| What | Constant | Value |
| --- | --- | --- |
| Share of its navy's ink a finish wears, at a value of `PALE_FROM` or under | `INK_SHARE` | 0.7 |
| Share a pale finish wears, at `PALE_TO` or over | `INK_SHARE_PALE` | 0.2 |
| Linear luminance of the authored base colour where pale starts | `PALE_FROM` | 0.55 |
| Linear luminance where pale is complete | `PALE_TO` | 0.8 |

### A pale finish stands over the register — SPEC (#2158)

The fade gave the Knights' alloy the right colour at the wrong value. The recolour puts
each model's brightest finish on one register, 0.16 linear (`CLADDING_CEILING`), whatever
value it was authored at. So alloy authored at 0.815 drew as bright as the Directorate's
red authored at 0.051: mid-grey steel, where Block 2 has it pale. The owner's call of
15 December 2026: **pale alloy is drawn at 1.5 times the register.**

- **A finish authored at 0.80 linear luminance or over is drawn at 1.5 times where the
  register puts it.** At 0.55 or under it stands where it stood. Between the two it eases
  on the fade's own curve, so a finish gives up ink and gains value by one measure.
- **The lift is by the finish's own value, as the fade is; the register is still by
  rank.** Every pale cladding the approved models carried was the brightest finish on its
  model, so each was drawn at 0.24.
- **No other cladding moves.** Under the Clarion's alloy at 0.24 its crystal
  stayed at 0.090, so the alloy stood 2.7 times over the crystal where it had stood 1.8. The
  one lamp base on the fade, the Veil's `spore_haze`, is drawn 1.09 times as bright.
- **The conn view alone.** The chart's sprite puts no model on a register: each pixel is
  drawn by its own albedo's value (`bake.ts`), normalised per model nowhere. So a sprite's
  pale alloy already stands 1.7 times over a dark navy's brightest finish, 0.49 against
  the Directorate's red at 0.29, and no sprite moves.

The hulls' alloy left this rule in [#2255](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2255):
a pale metal that is matte stands at 0.9 of the register and not at 1.5
([The Knights' hull finish](#the-knights-hull-finish--spec-2255)). Their yards' left it with
[#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258)
([The yards in their ships' finish](#the-yards-in-their-ships-finish--spec-2258)).
So no cladding is drawn at 1.5 now, and all the rule moves is the Veil's haze.

The Commune's `spore_pod` left it with
[#2280](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2280), accepted on
24 December 2026: authored at 0.539 it is under where pale starts
([The Commune's hull finish](#the-communes-hull-finish--spec-2280)).

The owner picked 1.5 on software frames, beside the alloy as built and at twice the
register, and accepted it on 17 December 2026 with the fade, on the named GPU's frames at
both qualities, the middle Clarion's blue-white bloom at High with it. Its number is SPEC,
held to `claddingInk.ts` as the fade's are.

| What | Constant | Value |
| --- | --- | --- |
| How far over the register a pale finish is drawn, as a multiple of it | `PALE_LIFT` | 1.5 |

### Grey plate wears less of the ink — SPEC (#2158)

The fade reads a finish's value, and value cannot tell grey plate from plate in the
navy's colour. The Consortium's `iron_grey` (0.232) sits under `hazard_amber` (0.510), so
both wore 0.70 and a Caisson's plate drew as amber as its paint: the finding #2157 merged
with. The owner's call of 15 December 2026: **grey plate wears 0.45 of the ink.**

- **A finish authored under 0.40 saturation wears 0.45.** Saturation is (max − min) / max
  of the base colour's channels in linear light. At 0.65 or over the finish wears what its
  value gives it. Between the two it eases, on the fade's curve.
- **A finish that is pale and grey wears the lesser share, not the product.** Pale alloy
  is the greyest finish any navy carries, at 0.109, and stays at 0.20. So no finish moves
  but an unpale grey.
- **Saturation is the finish's own, as its value is**, so a name greys alike on every
  hull: rule 3 again. A lamp's base is read the same way, and none is under 0.699.
- **Both renderers.** The mesh reads its material; the chart's sprite reads each pixel
  of the finish map (`bake.ts`), where no trim sheet is drawn. A sheet is grey and
  multiplies every channel alike, but on the albedo its multiply is rounded to a byte,
  and on a dark finish that moves saturation: off the albedo, nearly half the Caisson's
  `hull_black` pixels stood more than 0.02 off its mesh's 0.57.

What that does to the claddings the approved models carry:

| Share of ink | Finishes, with authored saturation |
| --- | --- |
| 0.45 | The Directorate's `horn_pale` (0.210) · the Consortium's `baffle_foam` (0.274) and `iron_grey` (0.284) · the Commune's `growth_ridge` and `spore_pod` (0.332) · the Directorate's `dull_steel` (0.382) |
| 0.48 | The Commune's `grown_steel` (0.459) |
| 0.57 | The Consortium's `hull_black` (0.519) |
| 0.66 | The Directorate's `shell_black`, `brim_black` and `ground_black` (0.590) |
| 0.68 | The Knights' `satin_steel` (0.607) |
| 0.69 | The Knights' `satin_table` (0.619), a cut stone's table ([the cut](#the-knights-cut--spec-2272)) |
| 0.70 | Every cladding from the Commune's `bio_vein_unlit` (0.699) up |
| 0.20, by value | The Knights' `satin_alloy` (0.109) |

0.40 sits just over the Directorate's two steels, the most saturated finishes authored as a grey;
0.65 sits under `bio_vein_unlit`, the least saturated finish authored as a colour but one. The first
four rows between are steels and near-blacks, at 0.026 linear luminance or under: dark enough that
the share they wear moves little on screen. The fifth, `satin_table`, is a pale violet, and it wears
0.69 for 0.70.

The owner picked 0.45 on software frames, beside 0.70 and 0.20, and accepted it on
17 December 2026 with the fade, on the named GPU's frames of every navy at both qualities.
Its three numbers are SPEC, held to `claddingInk.ts` as the fade's are.

| What | Constant | Value |
| --- | --- | --- |
| Share of its navy's ink a grey finish wears | `INK_SHARE_GREY` | 0.45 |
| Saturation of the authored base colour where grey starts | `GREY_FROM` | 0.65 |
| Saturation where grey is complete | `GREY_TO` | 0.4 |

### The Knights' hull finish — SPEC (#2255)

*Accepted as built on 23 December 2026, by the owner, on the named GPU's frames
([#2255](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2255);
[issue-2255](screenshots/issue-2255/step-1/README.md#on-the-gtx-1070)). It is the first of two
steps to [the target](screenshots/issue-2255/README.md) the owner picked that day: this finish
on all twenty hulls, and then eleven of them re-cut. Its numbers are SPEC, and
`packages/frontend/test/claddingInk.test.ts` holds the three tables here to the models and to
`claddingInk.ts`. Two limits stay TUNABLE, since no accepted frame shows them.*

The navy's alloy was a near mirror, and the water gives a mirror nothing to show. A plate
drew flat violet, or showed one of the rig's two lights whole and burned white. With every
lamp switched off all twenty hulls still burned, in 168 of the 240 views
[glare.mjs](screenshots/issue-2255/glare.mjs) takes. That is a glow no lamp makes, and a glow
means loudness ([graphics-standards.md](graphics-standards.md), gate 3).

The hulls wear five finishes now (`tools/hull-models/factions/hadron.mjs`). Each carries the hex of
the polished one it replaced, so it wears the same share of the ink. A sixth lies on a cut
stone's table ([The Knights' cut](#the-knights-cut--spec-2272)). The yards kept the polished ones
until [#2258](#the-yards-in-their-ships-finish--spec-2258), with two dulled alloys of
their own:

| Finish | Metalness, roughness | What it replaced |
| --- | --- | --- |
| `satin_alloy` | 0.4, 0.74 | `pale_alloy` 0.85, 0.22, and on a yard `alloy_white` 0.35, 0.28 and `alloy_dim` 0.35, 0.32 |
| `satin_indigo` | 0.3, 0.8 | `shadow_indigo` 0.35, 0.45 |
| `satin_crystal` | 0.1, 0.78 | `resonance_crystal` 0.4, 0.18 |
| `satin_seam` | 0, 0.8 | `crystal_seam_unlit` 0, 0.4 |
| `satin_steel` | 0.4, 0.75 | `dark_steel` 0.4, 0.4 |

The lamps' glass is as dull, on a hull and on a yard:

| A lamp's glass | Base colour | Metalness, roughness | What wears it |
| --- | --- | --- | --- |
| `crystal_seam` | `#1A1030` | 0, 0.9 | The navy's own light, on nineteen hulls, the Bio-reactor, the Slipway and the Vent Tap |
| `resonance_node` | `#2A1A50` | 0, 0.9 | The bluer light, on eight hulls, the Slipway and the Vent Tap |
| `crystal_panel_glow` | `#1A1030` | 0, 0.9 | The Cruiser's lit ports |
| `resonance_crystal_dim` | `#1E1038` | 0, 0.9 | The lit crystal of the Bastion, the Foundry, the Refinery, the Sentinel Turret and the Sounding Spire |
| `crystal_glow` | `#3A2560` | 0, 0.9 | The second lamp of the Bastion and the Sounding Spire |
| `forge_light` | `#3A2560` | 0, 0.9 | The Foundry's line and its launch mouth, its halls' port lights and its gantries' warning lights |
| `floodlight_glow` | `#3A2560` | 0, 0.9 | The Refinery's mouths, stack tips and works lights |
| `nav_light` | `#241744` | 0, 0.9 | The Sentinel Turret's marks |
| `heat_shimmer` | `#1A1030` | 0, 0.9 | The Sounding Spire's sheath, six percent opaque |

*The owner took the glass at 0.9, for the 0.1 to 0.4 it had, on 26 December 2026, from a trial in software
([#2333](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2333); [the count and the trial](screenshots/issue-2333/README.md)).
[The built models](screenshots/issue-2333/built/README.md) are the trial's, and the
owner accepted them on 27 December on [the named GPU's frames](screenshots/issue-2333/gpu/README.md).*

- **No flat plate mirrors a light, from any side.** That is what sets the roughness. At 0.58
  the alloy was clean from every camera the owner saw and still flashed from low and side-on,
  where the Lance's flat guard mirrored the rim light. At 0.74 it does not.
- **A matte pale metal stands at 0.9 of the register, not at 1.5.** The lift
  ([above](#a-pale-finish-stands-over-the-register--spec-2158)) is a mirror's, since polished
  alloy shows its value only where it mirrors a light. A matte plate shows it from every side,
  and at 1.5 it glowed all over. The rule reads the finish and not the navy: a pale metal
  eases from the lift to 0.9 as its roughness goes from 0.5 to 0.74. A pale finish under 0.2
  metalness is no metal, and keeps the lift. It is the conn view's alone, as the lift is.
- **Every facet is a flat face.** The kit's cones and lathes shared their normals round a rim,
  so a four-sided blade shaded as a soft bar. The export gives each cladding facet its own
  (`tools/hull-models/kit.mjs` `flatFacets`). Lamps keep theirs.
- **No two finishes share a plane**
  ([#2251](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2251)). On eleven hulls a
  crystal strip's rim lay in the rim of the plate under it, so which of the two showed was a
  pixel's rounding. The alloy stops 5 cm inside its strip now, and the Herald's and the Lance's
  transoms stand 5 cm inside their drive. `tools/hull-models/coplanar.mjs` reads what is left,
  and its test holds the navy's hulls to none but one lamp's foot on the Submersible, 0.006 m².
- **No lamp moved,** in place, area or strength.
- **The lamps' glass is dull.** Flat and polished, it mirrored the rim light. Seen from low with every
  light out, three hulls burned white, the Responsory at its bow, the Cruiser along its deck and the
  Offertory round its bow, and five yards did, the Vent Tap's panels the widest. A lamp's light is all
  in its `emissive`, so none moved in place, colour or strength.
- **At High the alloy is laid in swept plates, and a pale line runs along each convex rim** of
  the alloy and the crystal ([A navy's surface](art-direction.md#a-navys-surface)). The finish
  itself moves both qualities.

| What | Constant | Value |
| --- | --- | --- |
| Where a matte pale metal stands, as a multiple of the register | `MATTE_LIFT` | 0.9 |
| Roughness where a metal starts to count as matte (TUNABLE, no frame shows it) | `MATTE_FROM` | 0.5 |
| Roughness where matte is complete | `MATTE_TO` | 0.74 |
| Metalness under which a pale finish is no metal (TUNABLE, no frame shows it) | `METAL_FROM` | 0.2 |

No pale finish the approved models carry stands near either limit. The one pale metal is 0.74 rough
and 0.4 metal, and the one pale growth, the Spore Veil's haze, is no
metal. So either limit could move well to each side and no model would change.

What the acceptance settled:

- **Block 2** asked for "polished pale alloy" and "mirror facets" on every model. It asks for matte
  facets with a ground edge now, on a hull since this finish and on a structure since
  [the yards took it](#the-yards-in-their-ships-finish--spec-2258).
  [factions.md](factions.md), [art-direction.md](art-direction.md) and
  [style-neon-noir.md](style-neon-noir.md) say the same.
- **The look the owner accepted on 17 December 2026** had the hulls' alloy at 1.5 times the
  register and the Clarion's blue-white bloom at High. Both went, as the call said they would.

### The yards in their ships' finish — SPEC (#2258)

*Accepted as built on 25 December 2026, by the owner, on the named GPU's frames of
[the Knights' eight](screenshots/issue-2258/step-1/README.md#on-the-gtx-1070) and
[the Directorate's](screenshots/issue-2258/step-2/README.md#on-the-gtx-1070)
([#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258)). They had picked both
from [a mock-up](screenshots/issue-2258/README.md) that day. The numbers below are SPEC, and
`packages/frontend/test/claddingInk.test.ts` holds the table here to the constants.*

The Knights' and the Directorate's hulls went matte and their yards kept the polish. So a base stood
out from its own fleet, and from low it burned white with every lamp out. All sixteen yards wear
their hulls' finishes now, name for name, but for the rock under the Directorate's Vent Tap, below.

- **The opening base lays its surface larger.** At a hull's size the plates and the ribs read as thin
  stripes on the Bastion and the Foundry, 440 and 320 m across, so they lay them larger, and the Knights
  their ground edge with them. The other six wear a hull's size.
- **No shape, lamp, SIG or stat moved.** No yard costs a draw more but two of the Directorate's, below.

**The Knights'.**

- **Which part is alloy is a hull's rule too.** Seen from above, alloy is 57 to 91 % of a Knights
  hull's cladding. It was 64 % of the Bastion's, 44 % of the Foundry's and 20 % of the Slipway's, and is
  75, 58 and 68 % now. So a yard's broad bodies are alloy: the plinths, the Foundry's halls, every
  silo, the Slipway's slab and halls, the Bio-reactor's vessel.
- **What lies on an alloy body is shadow indigo,** a strip, a frame or a buttress, for alloy on alloy
  does not show. A leg, a boom or an anchor blade that reaches out past its body stays alloy, since its
  outline shows it. Two parts stay alloy for what is beside them: the lip along the Slipway's slip,
  whose floor is indigo, and the cap of the Bio-reactor's cistern, whose mouth is dark at rest and would
  not show on indigo. And two pairs of the ribs on the Bastion's dome are alloy on alloy, as they were
  before, and show faintly.
- **The Sentinel Turret is darker for it.** It had a dulled alloy of its own, which topped the register.
  The hulls' alloy stands at 0.9 of it.

**The Directorate's.**

- **A yard goes by its hulls' roles.** What is plated turns about `shell_violet` and `shell_black`: the
  Bastion's tiers, the Foundry's and the Slipway's tergites, the Refinery's body, every scute. Claws,
  mandibles, teeth and the Cantor's hydrophone spines are `horn_pale`. So are the seams, ridges and rings
  between shells, but for the raised seam across the Bio-Reactor's crown, which is `shell_black`. Pipes,
  cranes and tanks are `dull_steel`. No part is red.
- **A flat shell laid on a shell is lost.** The two draw alike, at 0.090 and 0.085 here and at 0.072 and
  0.068 on a hull, and what shows where a plate ends there is the pale lip between them. So the Cantor's
  lower tier, its three plates and the Slipway's floor are `dull_steel`, and the deck of the hull on the
  Slipway's blocks is `horn_pale`. A tergite or a scute stays shell on shell, since its curve shows it.
- **It stands a quarter over its hulls.** The pale edge darkens a yard's shell as it does a hull's. In its
  hulls' paint alone the opening base stood 11.4 L\* over the ground at Survey, in the mock-up, where the
  Commune's and the Consortium's accepted ones stand 13.2 and 13.0. A quarter over, it stands 14.2
  ([step 2](screenshots/issue-2258/step-2/README.md)).
- **The Vent Tap and the Bio-Reactor wear a second black** with no ribs: `ground_black` on the rock the
  one stands on, and `brim_black` on the mat and the slab under the other. Ribs would make a shell of
  either. It costs each a draw call, and the Cantor saves one, so the navy asks 120 of its 160
  ([the budget](graphics-standards.md#low-the-counted-budgets), "A mixed fleet").
- **The Vent Tap's rock is drawn under its yard,** at 0.65 of the yard's own black. At High the yard throws
  a flood on its own apron. In the yard's black that pool averaged luma 147 beside a lit mouth at 114, where
  the two had been level before the yard was dressed. The owner took the darker rock from a trial on the
  named GPU, and the build draws as the trial did ([step 3](screenshots/issue-2258/step-3/README.md)).
  Low throws no pool, and its rock is as dark, since one name is one value. At 0.055 on the register the
  rock stands under the palest prop's 0.06, the exception that
  [the rig's rule](art-direction.md#the-rig-falls-with-depth) names.

| What | Where | Value |
| --- | --- | --- |
| The size of the surface and its edge on the Bastion and the Foundry, as a multiple of a hull's | `yards` in the navy's `SURFACE` | 3⅓ |
| What a Directorate yard's cladding is drawn at, as a multiple of its hulls' | `YARD_LIFT` | 1.25 |
| What the rock under its Vent Tap is drawn at, as a multiple of the yard's own black | `GROUND_LIFT` | 0.65 |

What the acceptance settled:

- **Block 2** asked for "polished pale alloy with mirror facets" on a structure, and
  [factions.md](factions.md) for one "polished to a mirror". Both ask for matte now, as on a hull.
- **The Sounding Spire's blades** stay dark. At Low they were a faint navy and are near black now. The
  owner kept them as built: what shows there from a player's cameras is the crystal between them, and that
  is as bright as it was.

### The Knights' cut — SPEC (#2272)

*SPEC, for all eleven flat-backed hulls: the owner accepted it on 24 December 2026, on the
GTX 1070's frames of the Clarion
([step 2](screenshots/issue-2255/step-2/README.md#on-the-gtx-1070)). It is the shape they picked
the day before from three mock-ups ([issue-2255](screenshots/issue-2255/README.md)). What the
[five that fight](#what-the-fighting-hulls-added--spec-2273) and the
[five that support them](#what-the-support-hulls-added--spec-2274) added is SPEC too, with the numbers
each hull passes for itself. The owner accepted both the same day, on frames of
[the first five](screenshots/issue-2255/step-2/fighting/README.md#on-the-gtx-1070) and of
[the other five](screenshots/issue-2255/step-2/support/README.md#on-the-gtx-1070).*

Ten of the eleven were pressed spars, a four-sided lathe laid flat, and the Responsory a
ten-sided loft. So a back was one plate, a wing one slab and the long crystal one bar, each one
tone from above when matte. The cut gives the same plans a section. Outline and lamps hold.

- **A hull calls it and does not draw it** (`tools/hull-models/factions/hadron.mjs`, "The cut"):
  `bladeBody` with `ground`, `spine` and `finAndKeel` with `on`, `wings` with `ground`, on the
  tables it has. A hull may need numbers of its own (`ground`, `cut`). `bladeBody` hands back
  the back, and whatever stands on the hull asks it how high the skin is.
- **Not built:** a `seated` wing, since a ground wing lies about its plane, and a strip along a
  trailing edge. A builder refuses each.
- **The back is a ridge.** Two facets a side rise from a knife chine to a shoulder and on to a
  crown on the keel line. The belly is a V at the spar's old depth.
- **No crease stands near 25°,** where the client starts its pale line
  ([A navy's surface](art-direction.md#a-navys-surface)). A builder refuses one between 22° and
  26.5° on a blade, a wing, a fin or a tip lens, but for a blade's last run to a point.
- **The long crystal is stones in a channel** of shadow indigo bedded in the back, set where the
  inlay ran. Each setting stands the same distance past its stone's points and the settings
  touch at theirs. A setting is level out to its rim, so the rim shows lit round the stone.
- **A stone has a table.** A low girdle, two side facets at 60° and four point facets, at 47°
  to 50° on the Clarion, and on top a flat slab in `satin_table`: the crystal-glow hex as
  cladding, at metalness 0.1 and roughness 0.78. It emits nothing. It is a sixth finish on a hull
  that carried five.
- **The table wears the crystal's edge line** (`SURFACE.edges`), which is the ring round it.
- **A wing is ground to an edge.** A ridge runs root to tip and a bevel falls to the leading
  edge: 29° in the section square to that edge, a crease of 28.0° on the wing and 28.3° on the
  canard. An `edge` along the tip is cut as a lens on the wing's section, its wall 0.35 m at the
  tip's ends.
- **Each part the cut draws is one closed solid, port the mirror of starboard.**
- **A lamp keeps its place, and the hull comes to it.** The Clarion's channel rises to a level
  seat under the stern mark.
- **The Clarion's own, not the navy's:** the sweep of its joins aft from the crown, its stones'
  lengths and places, and its fin and keel as thin raked blades. `CUT` holds a default for the
  sweep, the fin and the keel; the Clarion's fin passes its own, a lean of 0.40 and a tip chord
  of 5/12. Another hull passes its own stones. Of the rest it takes the default, passes its own,
  or keeps the fin it has.

| What | Name in `CUT` | Value |
| --- | --- | --- |
| The back's two slopes, chine to shoulder and on to the crown | `slope` | 44°, 15° |
| Shoulder, of the half-beam; a join's sweep aft a metre out | `shoulder`, `rake` | 0.65, 0.3 m |
| Least turn of an edge, most of a join | `edgeDeg`, `joinDeg` | 26.5°, 22° |
| How deep a part is bedded | `sink` | 0.1 m |
| Channel over the skin, and its top, of its foot | `spine.proud`, `batter` | 0.2 m, 0.85 |
| A stone's width and each point, of its length | `stone.aspect`, `nose` | 1/3, 0.28 |
| A setting round its stone, and its top over the crown | `stone.margin`, `seat` | 0.4 m, 0.05 m |
| Its wall's lean, and its stone's girdle over it | `stone.lean`, `lift` | 0.05 m, 0.05 m |
| Crown facets' rise, of the width; the table, of the girdle | `stone.up`, `table` | 0.39, 0.55 |
| A wing's ridge, of the chord, and where it stands | `wing.rise`, `ridge` | 0.12, 0.42 |
| A bevel's turn, and its height, of the ridge's | `wing.bevel`, `land` | 29°, 0.9 |
| A tip stone's corner wall, each side of the wing; its cover | `tip.low`, `cover` | 0.175, 0.08 m |
| A fin's lean aft; its tip chord and a keel's | `fin.rake`, `tip`, `keel.tip` | 0.15, 0.45, 0.9 |
| A leading-edge sheath off the wing, inboard and at the edge | `lead.proud`, `edge` | 0.05, 0 |
| How far over 25° a stone's every crease turns | `steadyDeg` | 0.5° |

**Who wears it.** All eleven that were flat-backed: the Clarion, the pilot; the Lance, the Reciter,
the Responsory, the Herald and the Versicle since
[#2273](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2273); and the Verger, the
Cantus, the Antiphon, the Offertory and the Chorister since
[#2274](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2274).

#### What the fighting hulls added — SPEC (#2273)

- **Each hull has a section and stones of its own,** so five hulls are not five Clarions: four
  equal stones on the Lance, a row that shortens toward the Reciter's needle, one broken off at
  the Responsory's rings, two long ones behind the Herald's fork, and three that lengthen toward
  the Versicle's point. The Reciter's back is flatter and the Responsory's flank steeper than the
  Clarion's, since what stands on each could not move. A loft hands over its stations as a table.
- **The back carries the hull's light.** The key light comes from above, from astern and from the
  usual camera's far side, so a near facet darkens as it steepens. A flank that fills the hull's
  side reads as a dark wall between pale wings. So a steep flank stays narrow, under a wide roof at
  the navy's 15°. The Responsory's stands at 70° on a quarter of its half-beam, and its chine is no
  knife.
- **A stone shows every facet.** Each of its creases has to turn 25.5° or more: under the client's
  line two facets join, and the stone reads as one smooth bar. So a slim stone has short points,
  and its point facets lie at 33° to 44°.
- **An edge along the leading edge is a sheath** over the grind, in its own finish. It ends in the
  wing's knife edge, and the alloy under it stops 5 cm short of that edge.
- **A wing is rooted under the skin.** Handed the back (`on`), `wings` carries the root in along
  the wing's own edges until the hull covers its whole end, and refuses a wing no root covers. A
  root the skin covers by millimetres shows its pale edge through it, so a hull may name one
  further in (`root`), as the Reciter does. The Clarion's roots were buried as drawn.
- **A ring's cradle is borne on an arm**
  ([#2314](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2314)). Handed `arm`,
  `resonatorRing` draws a ground blade from the chine to 0.3 m inside the cradle, in the wings'
  section and rooted as a wing is. It refuses a cradle the flank already bears, one with under
  0.5 m of water to cross, and an arm whose end the cradle does not cover.
- **A wing whose two edges never meet** names the point its lines run to (`ground.apex`). The
  Responsory's canard runs to its fore tip, so all three of its free edges are knives.
- **A lamp on a ground wing lies on a level seat** in the finish the hull names (`lamp.seat`), its
  top where the plate's top was. A wing that stands through the seat is refused. `lampSeat` lays
  the same under a lamp on the back, where a channel cannot reach.
- **A seam across a cut hull is a band,** round a wing's section (`wingSeams`) or over a back's
  shoulder (`backSeams`), since a box laid on one face stands off the next.
- **A tine is a hipped roof** (`forkedBow` with `ground`). It has no root along the keel, so one
  face rises from each of its three edges at one slope, and the ridge between the inner and the
  outer face turns `wing.bevel`. Its edges lie on the chine's level, and its two strips are
  sheaths.
- **A flat transom is the body's end section** (`transom` with `on`), a frame a hand proud of the
  hull, where a box stood a metre over the chine. The Herald and the Lance end in one.
- **A small hull takes the metres at its size.** They were picked on the Clarion's 90 m.
  `cutScaled` gives each at a hull's share of that length and shrinks none below 5 cm, the stand-off
  that keeps two finishes out of one plane. The Versicle, 22 m, passes them: a setting 0.10 m round its
  stone. The Herald, 65 m, does too. Shares and angles do not scale.

#### What the support hulls added — SPEC (#2274)

- **The stones stand where the back is free.** The Verger's three lie one to a bay its frames divide
  the hold into. The Antiphon's three run ahead of its landing deck and the Offertory's four along
  its grip, astern of the flight deck. The Cantus sets none, since its back is the node's.
- **A hold is a back too** (`ground` with `hold`). Over its flank wall lie a short steep facet and a
  wide shallow one, and under it a bilge facet falls to a flat belly where a blade has its V. It is
  the Verger's, and what hugs it follows its section, as the frames do (`pressureRibs` with `on`).
- **A low back may pass under a deck.** The Antiphon's and the Offertory's roofs lie at 8°, so their
  two facets meet in a join under the channel and draw no line on the crown.
- **A channel on a deck** lies on a level plate (`plateBack`), and a lamp that was drawn as a pressed
  spar is closed at its ends and keeps its shape (`closedSpar`).
- **A tip stone may run past the tip,** as the Cantus's does. Past the wing it closes to a spur at the
  crest's height.
- **A root may end in open water** where carrying it in would widen the plan. Each of the Chorister's
  guards shows 0.22 m² of its own, where the plate's corner showed, and `cut.test.mjs` lets them off by
  name.
- **A segment of crystal is one great stone** (`greatStone`): a girdle, eight facets up to a flat
  top, and a table let into it. It is the Chorister's dome. The rule on facets holds from the girdle
  up, since only a camera under the hull sees the rest.
- **A rail at its lamps' height wants the back brought up to it,** or it stands as a dark wall. The
  Cantus's back swells under its seams (`swell`): from its foot the wall is 1.29 m at most, for 1.84.
- **A spine over more than one body is a level rail** (`spineRail`), bedded in whatever lies under it.
  It is the Chorister's, and holds its three lamps where they were.

### The Commune's hull finish — SPEC (#2280)

*Accepted as built on 24 December 2026, by the owner, on the named GPU's frames
([#2280](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2280);
[issue-2280](screenshots/issue-2280/step-1/README.md#on-the-gtx-1070)). It is the target the
owner picked from three mock-ups the day before, growth zones, on all twenty hulls and the eight
structures in one step ([the target](screenshots/issue-2280/README.md)). Its numbers are SPEC,
and `packages/frontend/test/claddingInk.test.ts` holds the three tables here to the models and to
the constant.*

The navy's rings, ribs and fins were modelled, in greens a shade off the skin's own. A growth
ring drew at most 8 % paler than what it stood on, so a hull read as one smooth pod. And the
skin was glossy: with every lamp switched off, 18 of the 20 hulls burned white from low and
side-on, in 32 of the 360 views [glare.mjs](screenshots/issue-2280/glare.mjs) takes of them.
That is a glow no lamp makes, and a glow means loudness
([graphics-standards.md](graphics-standards.md), gate 3).

No finish has metal in it now but the fitted steel (`tools/hull-models/factions/pelagia.mjs`):

| Finish | Base colour | Metalness, roughness | What wears it |
| --- | --- | --- | --- |
| `chitin_hull` | `#1E8463` | 0, 0.88 | A hull's skin |
| `algae_membrane` | `#1FA67A` | 0, 0.9 | A leaf's face, and a body of membrane: a mantle, a sheath, a sac |
| `growth_ridge` | `#B9C7A6` | 0, 0.88 | Every ring and rib, and the rim of every leaf |
| `spore_pod` | `#B9C7A6` | 0, 0.85 | Seeds, pods and buds |
| `deep_chlorophyll` | `#0B241E` | 0, 0.88 | A structure's skin |
| `algae_hull` | `#14664C` | 0, 0.9 | A structure's collars, drums and grips |
| `algae_teal_dark` | `#11563F` | 0, 0.9 | The Spore Veil's three lobes |
| `growth_ring_dark` | `#123C2E` | 0, 0.88 | The Abyssal Submersible's five broad rings |
| `bio_vein_unlit` | `#061206` | 0, 0.85 | A lamp the block lights in a later band |
| `grown_steel` | `#22302C` | 0.35, 0.78 | What was fitted and not grown |

The lamps' glass is as dull, on a hull and on a yard:

| A lamp's glass | Base colour | Metalness, roughness | What wears it |
| --- | --- | --- | --- |
| `bio_light` | `#0A1A08` | 0, 0.9 | The navy's own light, on every model |
| `bio_vein` | `#061206` | 0, 0.9 | The veins, seams and hatch rims of six hulls, the Slipway's line, launch sill and veins, and the Vent Tap's mouth and veins |
| `sensor_frill_lit` | `#3F6B2E` | 0, 0.9 | The Cruiser's frills, and the joints of its hydrophone masts |
| `forge_light` | `#2E3A16` | 0, 0.9 | The Foundry's line and its launch mouth |
| `floodlight_pale` | `#3A3F1E` | 0, 0.9 | The Refinery's mouths, stack tips and works lights |
| `spore_haze` | `#8FE36B` | 0, 1 | The Spore Veil's haze, which is no glass and stays as it was |

*The owner took the glass at 0.9, for 0.4 and the works' 0.3, on 26 December 2026, from a trial in software
([#2333](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2333); [the count and the trial](screenshots/issue-2333/README.md)).
[The built models](screenshots/issue-2333/built/README.md) are the trial's, but for the haze, which the trial
dulled too, and the owner accepted them on 27 December on
[the named GPU's frames](screenshots/issue-2333/gpu/README.md).*

- **Nothing mirrors a light, from any side.** That is what sets the roughness. The Foundry's steel
  beam and the Lure's dark dome were the last two claddings that did.
- **The lamps' glass is dull.** Flat and polished, it mirrored the rim light from low. With their lights
  out no hull reached the count's bar, the Sower by two pixels, and three yards did: the Vent Tap's
  panels, a strip on the Slipway's gantry and a panel on the Refinery.
- **One pale, on every model.** The register is by rank, so a model's brightest finish sets where
  the rest of it draws. All twenty-eight carry `growth_ridge` or `spore_pod`, at one value, so a
  skin draws alike on every one of them (`claddingInk.test.ts`). The Sentinel Turret carried
  neither. Its gun's three ribs wear the pale now.
- **The pale is bone and not a lamp.** At 0.539 linear luminance it is under where pale starts, so
  it takes no lift and stands on the register, at 0.16. At 0.332 saturation it wears 0.45 of the
  ink. The spore pale it replaces was drawn at 0.24.
- **A skin stands over the register by what its sheet takes.** The navy's trim sheet draws growth
  zones, which are mostly shade: its mean is 0.361 where the Directorate's is 0.938
  ([UV layout and trim sheets](art-direction.md#uv-layout-and-trim-sheets--spec)). So a finish
  under it draws at 1.9 times its place, and a lip stands over the ink where a groove falls under.
- **What was pale by finish alone went dark,** so that on a hull pale means a ring, a rib, a rim or
  a seed. The Harvester's hold lobes, the Bower's tail stock and the valve in the Verger's stern are
  skin. The Bower's six pale lobes and its mats, the Cruiser's first and third mantles and every
  launcher's sheath are membrane. On the yards the Bastion's dome and the Foundry's husks and pods
  went from the pale algae to the dark skin, under pale rings. Three pale things are none of those,
  and stand as the owner's frames drew them: the Drifter's four valves, the Slipway's husks and
  floor, and the Bio-reactor's slab.
- **A midrib is drawn, not built.** Eleven hulls carried a tube of ridge down each fin. The leaf's
  own midrib replaces it, on the Lure's four fan ribs too, which this file has lit while it sings
  and which were never lit in the game.
- **The Submersible's five rings stay dark.** They are 3 m wide where a growth ring is one, and in
  bone they read as tape round the hull. As segments a step under the skin they are what the owner
  picked, with a lit rim abaft each.
- **Seven rings stand higher, and one went.** Near an end of a hull a ring barely broke the skin,
  and in bone what came through read as scratches. The Light Scout's two outer rings, the
  Spinner's three, the Glider's after one and the Verger's foremost stand up to 0.2 m prouder.
  The Glider's foremost is gone: a ring that small is cut on five sides
  ([Block 2c](#block-2c--facets-and-panels-one-rule-a-navy)), and round a stem of thirteen only a
  corner of it came through. All were inside the outline, so no plan moved.
- **Two hulls read outside the panel band**
  ([Block 2c](#block-2c--facets-and-panels-one-rule-a-navy)), and both are left there: the
  Abyssal Submersible at 5.3 m and the Runner at 1.3 m, where it runs from 1.5 to 5. The measure
  counts parts. A midrib drawn on the sheet is not one, and the plate round a leaf is a narrow
  one.
- **No lamp changed,** in its place, its strength or the area it shows.
- **At High the skin's veins are paler than the skin**
  ([A navy's surface](art-direction.md#a-navys-surface)). Everything else moves both qualities.

| What | Constant | Value |
| --- | --- | --- |
| What a finish under the navy's trim sheet stands at, as a multiple of its place on the register | `TRIM_SHEET.LIFT.pelagia` | 1.9 |

What the acceptance settled:

- **The seed pods** drew near white, `#E8F0A3` at 1.5 times the register, in the look the owner
  accepted on 17 December 2026. They are bone.
- **The Corvette's seeds** wore membrane, accepted on 13 December, because the near-white
  outshone its running lights. In bone they draw at two thirds of what that did, and matte.
- **Block 2** gives the navy's skin as `#0B241E`, near black. A hull's skin is authored paler, and
  its sheet takes it back down.
- **Two things stay as built.** Seen from astern, the zones on a yard's pod close on its end in a
  ragged knot. And every other pod on the Slipway is bone, so they read as two kinds.

### The Consortium's hull finish — SPEC (#2296)

*Accepted as built on 24 December 2026, by the owner, on the named GPU's frames
([#2296](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2296)): the finish
([step 1](screenshots/issue-2296/step-1/README.md#on-the-gtx-1070)) and the paint that dims with the
lamps ([step 2](screenshots/issue-2296/step-2/README.md#on-the-gtx-1070)). It is the target the owner
picked from three mock-ups that day, working yellow, on all twenty hulls and the eight yards in one
step ([the target](screenshots/issue-2296/README.md)). The owner took the lamps' dull glass with them,
from a trial on that GPU
([#2323](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2323)), and the built models match
it there ([step 3](screenshots/issue-2296/step-3/README.md#on-the-gtx-1070)). Its numbers are SPEC, and
`packages/frontend/test/claddingInk.test.ts` holds the two tables here to the models and to the
constant.*

Two finishes are 65 % of a Consortium hull seen from above, black plate and old oxide, and the
recolour drew both as one dark brown. It sets a finish by its rank on its model, and both sat on
the floor. No plate stood more than 12 % off the next. So the rust, the old plate and the asset
numbers [factions.md](factions.md) writes could not be seen from any camera.

The four finishes and the lamps' glass keep their hexes and are matte now, as the foam and the ground
were already. These ten are all that the navy's models carry
(`tools/hull-models/factions/bathyarch.mjs`):

| Finish | Base colour | Metalness, roughness | What wears it |
| --- | --- | --- | --- |
| `iron_grey` | `#8C8378` | 0.12, 0.86 | Pale steel plate, sails, fins and fittings |
| `hull_black` | `#0E1418` | 0.12, 0.86 | A pressure hull's plate |
| `oxide_rust` | `#3D2B1F` | 0.05, 0.92 | Old plate, frames and straps |
| `hazard_amber` | `#F2B233` | 0.12, 0.86 | Paint: the gear a model works with, and its hazard strips |
| `amber_lamp` | `#1A1408` | 0, 0.9 | The glass of a lamp |
| `amber_vent` | `#120E06` | 0, 0.9 | The same, on a vent |
| `amber_flood` | `#2A2210` | 0, 0.9 | The same, on a floodlight |
| `amber_lamp_unlit` | `#1A1408` | 0, 0.9 | The same, on a lamp the block lights in a later band, dark until then |
| `baffle_foam` | `#1C1F22` | 0.1, 0.98 | The Baffle Barge's vanes and pads, which are foam |
| `ground_rust` | `#3D2B1F` | 0.1, 0.95 | The kelp and the basalt two yards stand on |

- **Nothing mirrors a light, from any side.** That is what sets the roughness. The Furnace's unlit
  burners were glass at 0.4, and showed three white lamps on its rails where no lamp is.
- **A lamp's glass is as dull as plate**
  ([#2323](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2323)). The lit lamps kept that
  0.4 until then. From low over the water a silent hull's flat ones burned white, the brightest things
  in the picture: the Derrick's floods, the Bulwark's deck panel, the Tender's skylight. At rest the
  same lamps washed pale. Turned right round at 18 degrees with every light out, the 28 models burned in
  45 of 1,008 views, on 14 of them, and none does now
  ([step 3](screenshots/issue-2296/step-3/README.md#what-a-script-counted)).
- **A finish is mixed from coats, not ranked** ([The Consortium's
  coats](art-direction.md#the-consortiums-coats)). The navy's sheet says how much light a plate
  keeps, how far it has rusted and where its paint has worn off, and the client mixes each of the
  four from that (`packages/frontend/src/game/coats.ts`). So each has a brightness of its own, the
  same on every model, and `claddingInk.ts` reads none of them. The chart still does, off the
  hexes, so a sprite keeps its one ink and takes the plate's light from the sheet.
- **Rust is a second ink**, `#9F5914`, the one hue on a hull that is not its navy's primary
  ([graphics-standards.md](graphics-standards.md) gate 4). It stands 43 dE from the nearest ink of
  another navy and 23.5 from the nearest light of the world, the vents' ember. Under each
  colour-vision palette it would fall on an ink of the Directorate's, so there the plate rusts in a
  darker shade of the primary (`palette.test.ts`).
- **What a model works with is painted.** Cranes and gantries, the Harvester's arms and buckets,
  doors and their locks, gun barrels, legs, the Light Scout's sensor head, the Beacon's drum, the
  Lure's fan. Each script names its own (`workingYellow`), and a lamp that is dark until its band is
  never one of them. Four that do no work are painted because the frames the owner picked drew them
  so: the Cruiser's screw tunnels, the Caisson's armour courses, the stays of the Bulwark's skirt and
  the Chorister's stub wings. The paint is chipped to the steel along its edges.
- **A hazard strip wears bars.** A part in `hazard_amber` that is not gear warns of something, and
  is paint in slanting bars with bare steel between them, 2.4 m a pair.
- **A number on every model** (`assetNumber`), stencilled on its back and, on a hull, on both
  flanks. A hull's is its length in metres, near enough, and a yard's its length in tens of them,
  but the Bastion is 001, the first thing entered. No two are alike. Every figure shows at the
  camera's home pitch, and no lamp stands on one (`coats.test.mjs`). It is cut into the plate it
  stands on, so it adds no part and no draw. A yard's is on top alone, where a player sees it.
- **A lamp changed in its glass alone:** its place, its strength and the area it shows are as they
  were. The paint is the lamps' own hue, so it is held under a lamp at rest.
- **The paint dims with the lamps** ([#2309](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2309):
  the owner's call of 24 December 2026). A silent hull's lamps dim by how loud it is at rest. Paint
  that did not dim outshone them at High on the twelve of the twenty hulls that rest over SIG 22, and
  at Low on eleven of those. So a hull's own lamps light its paint, the gear and the numbers alike. At
  rest and at anything louder it is whole. Under that it falls with them, down to what the black plate
  has, and a number all but goes out. A silent Harvester keeps 0.57 of its paint's light and a silent
  Derrick a third. The rule reads how loud the hull is and not which order it has, so a hull with its
  drive cut or in a Spore Veil, whose lamps are down too, does the same, and so does a yard in a Veil.
  An enemy's paint never dims, since the client is not told how loud an enemy is.
- **At High the plate is dented and its edges are worn to the metal**
  ([A navy's surface](art-direction.md#a-navys-surface)). Everything else moves both qualities.
- **No two finishes share a plane the camera can see**
  ([#2251](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2251);
  `coplanar.test.mjs`). Seven models had some, 1,922 m² in all, most of it the Slipway's gantry
  legs in its halls' walls and the Foundry's aprons under its bay walls. Each pair is parted
  inside the outline.

What stands under the coats, in linear light at full:

| What | `TRIM_SHEET.COATS.bathyarch` | Value |
| --- | --- | --- |
| Bare steel, the share of the navy's ink it wears, and of the sheet's rust | `FINISH.iron_grey` `LEVEL`, `INK`, `RUST` | 0.2, 0.45, 1 |
| Black plate, the same | `FINISH.hull_black` `LEVEL`, `INK`, `RUST` | 0.072, 0.45, 0.9 |
| Old oxide, the same, and the share of rust it wears for good | `FINISH.oxide_rust` `LEVEL`, `INK`, `RUST`, `STAIN` | 0.07, 0.18, 1, 0.47 |
| The steel under the paint | `FINISH.hazard_amber` `LEVEL`, `INK`, `RUST` | 0.2, 0.45, 1 |
| Fresh paint | `PAINT` | 0.24 |
| The share of its light the paint keeps with its hull's lamps out | `FINISH.hull_black` `LEVEL` over `PAINT` | 0.3 |
| Rust, whole | `RUST` | 0.145 |
| The plate a number stands on where its own is pale | `PANEL` | `hull_black` |
| Rust along the lip of a chip, where half the paint is left | `LIP` | 0.48 |

What the acceptance settled:

- **One ink a navy** was the rule, and rust is a second. The call the target was picked on said so.
- **Noise moved lamps and no plate.** This navy's paint dims below its hull's rest.
- **The black plate's share of the ink** is 0.45, where a finish at its saturation wears 0.57
  ([above](#grey-plate-wears-less-of-the-ink--spec-2158)).
- **The register.** The Directorate's brightest finish stands at 0.16 on a hull and 0.2 on
  [a yard](#the-yards-in-their-ships-finish--spec-2258), the Knights' at 0.144, and the
  Commune's at 0.3 for a sheet that takes two thirds back. The Consortium's steel is 0.2 where it is
  new, and averages 0.14 over the sheet with its age, its seams and its rust.

### What the approved models derived

Lamp bases are the near-black a `lamp()` puts in `color` for its emissive to sit on
(`kit.mjs`); emissives are that lamp's light; cladding is a `clad()` surface.

| Navy | Role | Values |
| --- | --- | --- |
| Consortium | emissive | `#B07A1E` `amber_vent` · `#FFD070` `amber_flood` |
| Consortium | cladding | `#1C1F22` `baffle_foam` (the Baffle Barge) · `#1A1408` `amber_lamp_unlit` (the lamp's base, in its glass, worn as cladding by a part the block lights only in a later band — the Furnace's burner nozzles, bow floods, ladder strips and manifold strip, lit only cutting; the Lure's fan and telson ribs and edge rows, the Verger's bay doors, the Tender's two derrick lamps, and the Bio-reactor's throats, ports, stack mouths and hopper chute) · `#3D2B1F` `ground_rust` (the rust token's hex under a second name — the Bio-reactor's kelp holdfast mat and the Vent Tap's basalt chimney, lobes and apron, ground the trim sheet leaves bare where the feet, clamp and flanges bolted into it keep their plate) |
| Consortium | lamp base | `#1A1408` · `#120E06` · `#2A2210` |
| Commune | cladding | `#B9C7A6` `growth_ridge` and `spore_pod` · `#1E8463` `chitin_hull` · `#14664C` `algae_hull` (all three in [the navy's finish](#the-communes-hull-finish--spec-2280)) · `#123C2E` `growth_ring_dark` · `#11563F` `algae_teal_dark` · `#22302C` `grown_steel` · `#061206` `bio_vein_unlit` (the vein's base worn as cladding by a part the block lights only in a later band — the Glider's tail veins, dark with the drive cut, the Weaver's and the Blight's stem veins, and the Rootstock's node-to-node vein, lit under way; the Lure's tergite-edge veins and bladder dome, lit under way or singing) |
| Commune | emissive | `#5FAE42` `bio_vein` (at strength 1 on the Sower and the Spinner, 0.2 on the Drifter's seams and the Glider's wing veins — a strength survives the recolour as a finish does) · `#E8F0A3` `forge_light` / `floodlight_pale` (the spore token as a light) |
| Commune | lamp base | `#061206` · `#0A1A08` · `#2E3A16` · `#3A3F1E` · `#3F6B2E` (`sensor_frill_lit`, a lit membrane) |
| Directorate | cladding | `#A89A97` `horn_pale` (the [pale edge](#the-directorates-hull-finish--spec-2248)) · `#0A0710` `brim_black` (the trench black token's hex under a second name, matte at 0.75 and wearing no relief: the brim of the Thurible's shield and the floors of its seven cells, #2268, and the mat and the slab the Bio-Reactor stands on, #2258) · `#0A0710` `ground_black` (the same hex and polish under a third name, for [the level it is drawn at](#the-yards-in-their-ships-finish--spec-2258): the rock the Vent Tap stands on, #2258) · `#3A3F4A` `dull_steel` (the navy's steel, [as dull as the shell](#the-directorates-hull-finish--spec-2248), #2297) · `#1A0810` `biolight_unlit` (the lamp base worn as cladding by a part the block lights only in a later band, and matte at 0.9 since #2297, as the lit lamps' glass is since #2329, so that no lamp mirrors a light — the Verger's bay doors, the Lure's fan ribs and tergite-edge rows, and the Bio-reactor's throats and ports) |
| Directorate | emissive | `#E0506A` `gullet_glow` · `#E07A8C` `forge_light` / `floodlight_hot` |
| Directorate | lamp base | `#1A0810` `biolight_crimson` · `#2A0C14` `gullet_glow` · `#40141C` `forge_light` / `floodlight_hot` |
| Knights | cladding | `#1C2230` `satin_steel` (the Offertory's cradle floors, the Thurible's cell floors, and a yard's pipes, masts and struts) · `satin_alloy`, `satin_indigo` and `satin_crystal`, three tokens' hexes [as this navy wears them](#the-knights-hull-finish--spec-2255) · `satin_table`, the crystal-glow token's hex worn as cladding by a cut stone's table ([the cut](#the-knights-cut--spec-2272)) · `#1A1030` `satin_seam` (the seam's lamp base worn as cladding by a part the block lights only in a later band — the Bio-reactor's throats, dome seams and cistern mouth, the Herald's tine seams, the Lance's guard edges and rail, and the Tocsin's rail, crown seams and crystal spine, lit under way or firing, and its drive prism, lit under way and dark in the firing state it is built in; the Offertory's fore inlay and guard edges, and the Versicle's guard edges, lit under way; the Verger's hatch doors and the Lure's fan ribs) |
| Knights | emissive | `#9B6CF9` `crystal_panel_glow` · `#A77CFF` `resonance_node` |
| Knights | lamp base | `#1A1030` · `#1E1038` · `#241744` · `#2A1A50` · `#3A2560` |

### The Directorate's hull finish — SPEC (#2248)

*Accepted as built on 23 December 2026, by the owner, on the named GPU's frames
([#2248](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2248);
[issue-2248](screenshots/issue-2248/step-1/README.md#on-the-gtx-1070)). It is the first of two
steps to [the target](screenshots/issue-2248/README.md) the owner picked that day: this dark
finish on all fourteen hulls, and then their shapes. Its numbers are SPEC, and
`packages/frontend/test/claddingInk.test.ts` holds the two tables here to the models.*

The navy's hulls wore two finishes side by side: nine in `chitin_violet` and `chitin_red`,
and the four shared kinds and the Submersible in six names of an older pass. The recolour
lifted the red 3.1 times over its own value, so a dark wine drew as pink plate. All fourteen
take one set now (`tools/hull-models/factions/directorate.mjs`, `hullSkins`).

| Finish | Base colour | Metalness, roughness |
| --- | --- | --- |
| `shell_violet` | `#2D1B3D` | 0.12, 0.74 |
| `shell_black` | `#0A0710` | 0.14, 0.74 |
| `horn_pale` | `#A89A97` | 0.12, 0.74 |
| `dull_steel` | `#3A3F4A` | 0.38, 0.74 |

*Satin was accepted on 24 December 2026, on the named GPU's frames
([step 3](screenshots/issue-2248/step-3/README.md#on-the-gtx-1070)): the shells at 0.74 for the 0.5 of
the day before, the steel at 0.74 for the 0.44 it had as `weld_steel`, and the dark lamp
glass, `biolight_unlit`, at 0.9 for 0.4. The owner took the edge at 0.74 for 0.62 with them, from a trial
on that GPU ([#2318](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2318)). The built hulls
draw as it did ([step 4](screenshots/issue-2248/step-4/README.md#on-the-gtx-1070)).*

The hulls and the eight structures share their lamps, so one set of glass serves both:

| A lamp's glass | Base colour | Metalness, roughness | What wears it |
| --- | --- | --- | --- |
| `biolight_crimson` | `#1A0810` | 0, 0.9 | The navy's own light, on every model |
| `gullet_glow` | `#2A0C14` | 0, 0.9 | The Dredge's gullet and hopper, the Refinery's two mouths, the Slipway's line and sill, and the Vent Tap's mouth and floods |
| `forge_light` | `#40141C` | 0, 0.9 | The Foundry's line and its launch mouth |
| `floodlight_hot` | `#40141C` | 0, 0.9 | The Refinery's stacks and lure lamps |
| `biolight_unlit` | `#1A0810` | 0, 0.9 | A lamp the block lights in a later band, dark until then |

*The owner took the lit glass at 0.9, for 0.4 and the works' 0.3, on 24 December 2026, from a trial in
software ([#2329](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2329);
[step 5](screenshots/issue-2248/step-5/README.md)), and the built models match it on the named GPU.*

- **The shell** alternates `shell_violet` and `shell_black`: the bruise violet and trench
  black tokens, in satin. No plate is red. What is grown broad beside the plates takes
  the violet too: a dome, a claw's arm, a leaf of a tail fan, the Harvester's skirts and
  oars, the Acolyte's limb bones.
- **The edge** is `horn_pale`, outside the navy's four tokens. It is the trailing lip of each
  plate, and what the hull bites or listens with: a claw's fingers or their tips, a jaw's
  teeth, a hydrophone, an eye. On the orbs step 1 found, a heavy collar or a raised ridge
  stayed black and the edge was a line along its crest, and some lips were buried. A
  [lapped plate](#the-directorates-lapped-shells--spec-2268)'s lip is its own after
  band, so every plate of the fourteen hulls shows one.
- **The edge is matte.** Polished, its flat faces mirrored the rim light from a low camera,
  and the Acolyte's hydrophones flashed white like lamps. The owner picked matte over the
  mock-up's polish on 23 December 2026, at 0.62. From 12 degrees the lip of the Dredge's scoop and one
  on the Succentor's back still burned, so it has been as dull as the shell since
  [step 4](screenshots/issue-2248/step-4/README.md).
- **The lamps' glass is dull.** Flat and polished, it mirrored the rim light, and the Dredge running
  silent showed white panels from low: its hopper and the lamp in its scoop. A lamp's light is all in
  its `emissive`, so none moved in place, colour or strength.
- **The edge darkens the shell.** The register is by rank, so a pale finish on a hull takes
  the rest down with it: the two shells draw at 0.072 and 0.068 linear, where the red plates
  drew at 0.160. So every hull carries it (`claddingInk.test.ts`).
- **Everything else is black,** what was grown, or `dull_steel`, what was fitted.
- **A square photophore is three small points** in a short rank along its plate's contour.
  The three stand on one part, read at their middles: one plate's skin. They give out what the pad did: area times strength is
  held. From above, ten hulls give 99 to 104 % of the light they gave, the Corvette 96, the
  Precentor 95, the Chorister 93 and the Submersible 91, whose rims no longer glow. The
  Acolyte's four knees take one point each: a knee is 2 m long, and a rank hung half over
  it. Domes, strips, sills, rims and tips are as they were. The Treble's two marks are small
  already, and stay two.
- **The chart holds a hull's light and not each light's share.** The bake draws any strength
  over 1 as 1, so a mark that was a pad at 1 gives about 0.6 of its light there, and the
  hull's gain makes up the sum from its other lamps. The marks' share of the map's light
  went from 27 to 18 % on the Dredge, 20 to 13 on the Verger and 50 to 37 on the Succentor.
- **Some lights moved,** where a rank did not fit its pad's station. The Dredge's and the
  Succentor's flank rows stood 1.4 and 1.5 m apart across the keel, and as ranks those read
  as mirrored pairs, so port was stood half a step off starboard. The second step laid most
  of the navy's lights again, each on one lapped plate, and held what each hull shows from
  above ([below](#the-directorates-lapped-shells--spec-2268)).
- **At High the shell wears a relief**
  ([A navy's surface](art-direction.md#a-navys-surface)). The finish itself moves both
  qualities.

What the acceptance settled:

- **The Submersible's block** asked for "a fainter red along the plate rims, the tail joints,
  the rostrum and the claws". Those parts are unlit now, the rims and the claws in the pale
  edge and the rostrum in the shell, so its bow beam starts at its head light
  ([The lamp each beam starts at](#the-lamp-each-beam-starts-at)). The owner chose the pale
  rims, like the other thirteen hulls', over keeping the glow on this one, and the block says so.
- **The Light Scout's reading** of 9 December had red lips on its plates. They are pale.
- **The shells went from half polished to satin** in
  [#2297](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2297). At the 0.5 they were
  accepted at, a back seen from low and abeam mirrored the rig's rim light and burned white, on the
  orbs and on the plates alike ([step 2](screenshots/issue-2248/step-2/README.md#on-the-gtx-1070)).
  No lamp makes that glow, and a glow means loudness
  ([graphics-standards.md](graphics-standards.md), gate 3). With every lamp out and each hull turned
  right round, ten burned in 71 of 1,008 views, and none does now
  ([step 3](screenshots/issue-2248/step-3/README.md)). Those views are from 18 and 22 degrees. From 12
  [the pale edge burned on two hulls](screenshots/issue-2248/step-3/README.md#the-pale-lips-from-low)
  until it went as dull. From above at High, the hulls draw 15 % darker on average, 8 to 19 by hull.
- **Two hulls stood past the navy's panel band** (Block 2c, 1 to 3 m) until the second step
  redrew them: the Submersible, which read a median edge of 3.45 m, and the Verger, 3.60 m.
  They read 2.7 and 2.5 m now.

The eight yards wear it since
[#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258)
([The yards in their ships' finish](#the-yards-in-their-ships-finish--spec-2258)).

### The Directorate's lapped shells — SPEC (#2268)

*Accepted as built on 24 December 2026, by the owner, on the named GPU's frames
([#2248](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2248);
[step 2](screenshots/issue-2248/step-2/README.md#on-the-gtx-1070)). The shape is the one the
owner picked the day before from three mock-ups of the Thurible
([the target](screenshots/issue-2248/README.md)). Its numbers are SPEC, and
`tools/hull-models/test/lapped.test.mjs` holds the table here to the builder.*

The navy's hulls were spheres in a row, so a body read as beads. A lapped plate
comes out narrow from under the plate ahead, flares to a lip that stands over the plate astern,
and draws its two after corners out to points. So every join is a waist in the plan and a shadow
from any camera, which is what the silhouette law has always asked for
([factions.md](factions.md#the-directorate-overlapping-segments-reaching-forward)).

- **One builder draws it** (`tools/hull-models/factions/directorate.mjs`, `lappedShell` and
  `lappedPlates`). A hull hands over a table of stations and asks the shell back how high it
  stands and how wide, and both are read off the facets as cut, so what is seated by them meets
  the shell. A plate is fitted under the lip ahead whatever the two sizes, since most of the
  navy's hulls are widest amidships behind a smaller head, and one that does not lap is refused.
- **A plate is one closed solid.** From low, from astern and from underneath, what shows under a
  lip is a dark face. The builder refuses a plate with an open edge, one whose corners are
  drawn so long that its rim folds back over it, and one whose belly hangs below the belly
  ahead of it, and says what to change.
- **The pale edge is the plate's own after band.** Nothing can bury it, as step 1's lips were
  buried on four hulls. Every plate has one, the last of a tail and the Succentor's five deck
  plates with it: without, the deck read from low as one long hull.
- **A light lies on one plate's skin.** On a lip, under one or across a join, it is refused, or
  moved to the nearest clear station where a rule laid it. No mark is lost from the home camera:
  a spine, a corner or a fitting that hid one was moved off it. From low, six on far flanks went
  behind a plate, a dome or a hopper, and the fleet shows as much of its light as it did
  ([marks.mjs](screenshots/issue-2248/step-2/marks.mjs)).
- **Lapping costs a hull 16 points of its own searchlight at most.** A plate is flatter than its
  sphere, so a lamp close behind a head loses its beam to it, as the Lure's and the Succentor's
  did at first. The Verger lost the most, 16 % of its beam for none, past the 2 m the game leaves
  out ([step 2's table](screenshots/issue-2248/step-2/README.md)). Five hulls lost most of theirs
  in spheres and still do: the Precentor, the Treble, the Dredge, the Chorister and the Light
  Scout.
- **A hull keeps what tells it:** its length, its claws, booms, domes, fans and berths, its
  lamps by name, count and strength, and the light they show from above to within 4 %. And it
  keeps its size to the eye. A plate is as tall and as wide as its sphere at the lip alone, so
  a hull that takes its spheres' numbers comes out a fifth smaller. From the target's cameras
  the body shows 87 % or more of what the spheres showed, where the picked frame shows 92.
- **The crescent shield is the Thurible's alone,** and of the hulls so is `brim_black`, its rim's finish: the
  black shell's colour with no ribs, matte at 0.75, since at the 0.5 the shell then had, the flat rim flashed
  white at the bow from a low camera. Every other head is a plate with a closed, rounded prow, or
  stays square behind a scoop.

A plate takes these unless its hull gives its own, as the Thurible does for how wide and how tall
each comes out and how far its corners are drawn:

| What | Name in `LAPPED` | Value |
| --- | --- | --- |
| Half-beam a plate comes out at, of its lip's | `tuck` | 0.66 |
| Crown's height there, of its lip's | `low` | 0.75 |
| How far aft a corner is drawn, of the half-beam | `spur` | 0.2 |
| The pale lip, of the length | `lip` | 0.075 |
| The dark neck, of the length | `neck` | 0.2 |
| The underside's depth, of the crown's height | `belly` | 0.62 |
| The raised axis, of the crown's height | `crest` | 0.16 |
| A foremost plate's prow, of its length | `nose` | 0.55 |

**Who wears it.** All fourteen hulls: the Thurible, the pilot, and the other thirteen since
[#2269](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2269),
[#2270](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2270) and
[#2271](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2271). The eight yards keep
their round shapes: [#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258)
gave them the finish and moved no shape.

### One name, one value — held since #888

Until #888 the approved binaries broke rule 3 nineteen times inside their own navies: four
names split on a cladding's hex (`growth_ridge`, `algae_hull`, `weld_steel`,
`shadow_indigo`), and fifteen more on metalness and roughness, on a lamp's base or light
(`biolight_crimson`'s and `biolight_green`'s bases among them), or on two-sidedness. Nearly every split ran the same way, a
structure pass or the four shared kinds' older series against the hulls of its own navy,
which says those passes were authored without the hull modules open rather than that
anyone disagreed. The ports had to keep them, since a port matches its approved binary
finish for finish.

Phase 6 of #540 took them all, on the rule that settles every split: **the hull value is
canonical.** A name carries the value its hulls carry, and where no hull carries it, the
value most of its structures do. Each navy's module holds one `ink` table, so re-finishing a
fleet is one edit; and where a lamp's name split with one value sitting on its own token,
lit through and through, it went onto the name's near-black base. Where one name was
two things it became two names: the Cantor's three open shell plates were
`chitin_violet_open`, double-sided, until #2258, and the Knights' lit settlement crystal joined
`resonance_crystal_dim`. `npm run check:models` fails on a name at two values inside a navy,
and on a model file that is neither an `env-` prop nor named `-<navy>.glb`;
`node tools/hull-models/finishes.mjs` lists the splits.

A value is everything a finish carries **except its emissive strength**. Strength is a
lamp's resting loudness, each model's own, approved against its SIG band and carried into
the conn view as it stands (`rosterModels.ts`), so `biolight_crimson` at 2.4 on one hull and 6
on another is one fixture at two loudnesses. Where a lamp's light moved onto its name's
value, its strength moved the other way so the resting luminance held: the Consortium
Cruiser's `amber_vent` burns at 3.516 on `#B07A1E` where it burned at 2.2 on `#F28A1E`.
Metalness and roughness survive the recolour where a hue does not, so the finish moves are
the visible ones, in the conn view; the chart's bake reads base colour and light alone.

**A finish is a draw call.** At the Low quality every finish a model wears costs a call, however
many of it are in the water, and a navy's models have one share of the frame's calls between them
([graphics-standards.md](graphics-standards.md) gate 6, "A mixed fleet"; #2319). A finish a model
wears already is free to use again; a new one is spent out of that share.

### Two names, one fixture — folded in #891

The rule is by name, so two names for one fixture passed it, and #888 left them as a
finish decision of their own. #891 made it, on the same rule — the hull value is canonical,
and a name is the family's where the value is:

- **No lamp but the Veil's haze sits on its token.** `recolor` (`rosterModels.ts`) sets a model's register
  by its brightest material, lamp bases included, and seven lamps carried a token as their
  base — five the same token as their light, and the Knights' panel glow and sheath the
  crystal-glow token under lights of their own. On the Consortium's Bastion, Refinery and Turret
  (`work_lamp`, `port_glow`) that base was the anchor at 2.2× `iron_grey`, so the grey
  rendered at 0.109 where the ceiling is 0.160; on the Directorate's Light Scout, Corvette,
  Harvester, Cruiser and Submersible (`red_photophore`, `photophore`) it was the anchor at
  3.25× the red beside it (`abyssal_red`, or `edge_red` on the Submersible), so the red
  rendered at 0.096 where the tergite hulls put theirs at 0.160. The Knights' three
  (`crystal_core_glow`, `crystal_panel_glow`, `heat_shimmer`) anchored nothing under the
  Cruiser's `pale_alloy` and the Spire's `alloy_white`, and moved for the rule. Each went onto its family's near-black, and where
  nothing but a roughness under an emissive was left to tell two names apart, the family's
  name took it: `amber_lamp`, `biolight_crimson`, `crystal_seam`. The panel glow keeps its
  name for its own light, the sheath for its six percent. No strength moved — which puts
  one name on two materials inside a file for the first time, the Bastion's and the
  Refinery's `amber_lamp` at 2.4 and 1.1, the Veil's `bio_light` at 2.2 and 0.9 and the
  Commune Cruiser's at 1.6 and 1.5: one fixture at two loudnesses, which every consumer groups by material rather than by name
  (`recolor`, `mergeByMaterial`, `check.mjs`), and which `parts.mjs` cannot tell apart.
  The Submersibles' and the Barge's heavier finishes went with their names: the Consortium
  Submersible's grey keeps 0.68 of its colour as diffuse where it kept 0.40, its black 0.75
  where it kept 0.45, and the specular a lower metalness loses gives most of that back — the
  Barge, carrying the same move, reads about five percent lighter in the conn view
  (`891-structures-before-after.png`, the 55° row).
- **The hyphenated names folded.** The Submersibles', the Baffle Barge's and the Spore
  Veil's r184 names went onto the names that share their hex, at the hulls' value or the
  structures' where the structures have a name of their own —
  `hull-black` onto `hull_black` and so on down the Consortium's five (the running light
  shared `amber_lamp`'s emissive and took its base), `chitin-hull` onto
  `chitin_hull`, `spore-pale` onto `spore_pod`, `algae-teal` onto `algae_membrane` on the
  hull and `algae_hull` on the structure, `deep-chlorophyll` onto `deep_chlorophyll`, `biolum-vein`, `bio-vein` and `bio-vein-dim`
  onto `bio_light` — and four kept their value and lost the hyphen only: `baffle_foam`,
  `growth_ring_dark` and `algae_teal_dark`, hexes of their own, and `spore_haze`, a fixture
  of its own.
- **The Commune's pairs.** `biolight_green` was `bio_light` on a second near-black, and is
  `bio_light`; so was the Cruiser's `bio_vein_lit`, on a green (`#2A4A20`), and it is
  `bio_light` at its 1.5; `spore_pale` was `spore_pod` to the value, and is `spore_pod`.

What stayed, and why. The Knights' structures light a fixture of their own, the
crystal-glow token over `#3A2560`, under three names — `forge_light` and
`floodlight_glow` because three navies name their Foundry's light `forge_light` and their
Refinery's `floodlight_<own>` (the Consortium's works light `amber_lamp`), and `crystal_glow`
on the Bastion and the Spire — with the
turret's `nav_light` over `#241744`: a family on bases paler than the hulls' `#1A1030`, and
one value under three names because the works' names
onto `crystal_glow` would part the Order's Foundry from the other two and `crystal_glow`
onto a works' name would misname the settlement's lamp. Until
[#2333](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2333) dulled every lamp to
one number, it was polished past the hulls' 0.4 as well, at 0.2 and 0.3, as `alloy_white`
was to `pale_alloy`. `growth_ring_dark` (`#123C2E`) sat a
shade off `growth_ridge` (`#14382C`) and stayed, the rule being by hex. #2280 took the ridge to
bone and left it the Submersible's. `deep_chlorophyll`
and `algae_hull` are the Commune's
structures' names beside the hulls' `chitin_hull` and `algae_membrane`, a step of finish
apart on purpose (`factions/pelagia.mjs` says why); `spore_haze`'s base is the token at
0.16 opacity — a glow with nothing under it, and the one lamp left on its token; the
Directorate's `edge_red`, a lit cladding, the abyssal-red token glowing faintly at 0.12 on
the Submersible's rims, stayed until #2248 put that navy's hulls in one finish; and the
Commune Cruiser's `sensor_frill_lit` is a
lit membrane, two-sided like the sheet it is, on a green of its own (`#3F6B2E`, in the
registry above) under `spore_pod`, anchoring nothing. The Drifter's four `bay_valve_*`,
open quarter-shells in single-sided `algae_membrane`, were checked at 12° of pitch from
eight bearings against a two-sided render of the same file: nothing differs but a
one-pixel silhouette fringe that rings the closed chitin orbs too, and a 3-px see-through
at the bow tip where the pod's lathe is open at its point — no valve, and older than this
change. A valve's one open edge is its equator, facing down, so no camera above the
waterline sees in, and the shells stay single-sided: #2028 clad them in `growth_ridge`,
single-sided too, on the same geometry, and left the membrane at their lips.

One correction landed with the #649 ports and belongs here rather than in a module comment:
`#5FAE42` was described as the biolight token at half strength. It is not a scaling of
`#8FE36B` at all — its linear channels are 0.42, 0.55 and 0.37 of it — but a hue of its
own, the Sower's.

## Block 2c — facets and panels, one rule a navy

Block 1 asks for "low-to-mid poly with crisp facets", and until #919 no navy could say what
that meant in a number. Every round part carried whatever count its first author picked —
Phase 3 ported each faithfully and Phase 4 built beside it — so on `9502d0e` a Consortium
cylinder ran from four sides to twenty-eight and a Commune ring from four to a hundred and
twenty-six, with no rule a reader could state. This section is the rule: **one facet edge
a navy**, so that a part's count falls out of its size and re-faceting a fleet is one
number in its module. `tools/hull-models/facets.mjs` is the measure, and its header says
how a ring is read; each navy's module exports `facets` and `panels` beside its `ink` table,
and the measure names every ring off the rule and every model outside its band.

**The chord rule.** A round part of radius *r* carries
`n = offset + step · round((2πr / edge − offset) / step)` facets, held between a floor and a
ceiling: the count whose facet is nearest the navy's edge, on the lattice `offset + k · step`
— every count at step 1, the even ones at step 2, the odd ones at step 2 from 1. A *ring* is
any closed run of facets round an axis — a cylinder's or a lathe's rim, a torus's ring and
its tube, a capsule's round, and a sphere's parallels **and its meridians**, which are rings
under the same rule. A ring that closes in a fraction of a turn is held to that fraction of
the rule's count, so a sphere's meridians are the rule's count at its radius over half a
turn and its round the rule's count at the widest ring those meridians draw (`orbFacets` in
`tools/hull-models/facets.mjs`), never under three's floors of three and two — never the
`(32, 16)` three.js defaults to — and an odd rule does not call every orb wrong for closing
its meridians in half a turn. A capsule's meridian is its two caps, each a quarter turn of one
count, so it is held to the rule's share of a quarter turn, cap by cap: read over the half
turn both make, its count is always even and an odd half-turn share named every capsule
(#1371).
A part scaled flat is read at the radius its widest facet is a chord of, so a squashed
tergite is judged as the wide thing it is — and a part pressed by its root, a Bastion held
under the drawn surface (#960), the same: each navy's `cut` takes the press and prices the
part as the file draws it.

**A section keeps a count, not a shape.** A four-sided spar is a square, a five-sided spine
a pentagon, a six-sided horn a hexagonal crystal: a shape the navy cuts at any size, listed
in its `sections`, and the rule never rounds it. But the measure cannot tell a six-facet
horn from a six-facet silo, so a listed count keeps *every* prism, pipe, ring and tube at
that count in the navy, and a navy lists one only where every ring at it is its own — or
lists it with the parts it is on, `{ turn, parts }`, matched as tokens of the node's name,
where one count is a shape on a beak and a builder's default on a seam tube. Each
paragraph below names what its sections keep. A section never exempts an orb or a
capsule, which are round by what they are: a six-round lamp bud is a coarse circle, not a
hexagon, and the rule judges it.

**Panels** are the other axis: how finely the chart sees a surface divided from above. The
measure takes every unlit part that owns at least a quarter of a square metre of plan at the
maps' four cells a metre and reports the edge of the median one, `√(median area)`; a lamp is
light, not panel. The edge rather than a count per area, because a count per area is a
statement about size — the Consortium's 20 m Spark reads 28.7 panels a hundred square metres
and its Bastion 0.03, for the same riveted plate — where the median edge holds across a
hull's length and reads as its navy. It counts parts, so a plate split into coplanar pieces
of one finish lowers the median and changes nothing the chart sees: the pass moves a median
only with a division that shows, a seam that reads in value or relief or a fitting that
stands proud. Each navy bands it twice, hulls and structures, because a structure's pads are
not a hull's plates. The structure band is the hull band at the chart's ratio of densities,
4 px/m to 1.5 px/m ([graphics-standards.md](graphics-standards.md) §6), rounded to the half
metre — the same grain on the chart. That is a judgement and not a derivation: 1.5 px/m
was chosen for a structure's memory class (`tools/hull-maps/build.mjs`), and in the conn
view a structure's parts are drawn at the same metres as a hull's, so the ratio says a
structure is dressed 2.7× coarser than a hull, taken because it is the one number in the
law that relates the two classes and the one the pass can argue against with a screenshot.

| Navy | Facet edge | Floor | Ceiling | Step | Sections | Hull panel | Structure panel |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Consortium | 2.5 m | 6 | 14 | 2 | 4 | 0.75–2 m | 2–5.5 m |
| Commune | 1.5 m | 5 | 16 | 1 | — | 1.5–5 m | 4–13.5 m |
| Directorate | 2.0 m | 5 | 15 | 2 from 1 | 5; 4 on named parts | 1–3 m | 2.5–8 m |
| Knights | 3.0 m | 4 | 12 | 2 | 4, 6 | 2–6 m | 5.5–16 m |

What the rule yields, facets a turn at the radii a hull is made of:

| Radius | 0.5 m | 1 m | 1.5 m | 2 m | 3 m | 4 m | 5 m | 6 m | 10 m |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Consortium | 6 | 6 | 6 | 6 | 8 | 10 | 12 | 14 | 14 |
| Commune | 5 | 5 | 6 | 8 | 13 | 16 | 16 | 16 | 16 |
| Directorate | 5 | 5 | 5 | 7 | 9 | 13 | 15 | 15 | 15 |
| Knights | 4 | 4 | 4 | 4 | 6 | 8 | 10 | 12 | 12 |

Read across, the table is four languages, and the first thing it says is the law's own
ranking of the four navies' curves. "Organic, curved" is the roundest; a chitin shell is
round but hard; "no curve unless a pressure vessel demanded it" is boxes with a few
cylinders; the Order is planes. So the edges are a ladder — a metre and a half, two, two
and a half, three — that runs from the navy that grows to the navy that polishes, and from
two metres of radius up the yields table ranks them so at every column: the Commune carries
the most facets and the Order the fewest, with the Directorate and the Consortium between
them in that order — the Consortium and the Order tying at 6, 8 and 10 for a few decimetres
between the columns (2.4–2.8 m, 3.34–3.6 m and 4.3–4.4 m). Under 1.3 m every navy is on
its floor, where the Consortium's six is over the grown navies' five, because a floor is
what a drum needs to read as a drum and not where a navy stands on curves; the Commune
passes it at 1.55 m and the Directorate at 1.91 m. The steps are
four lattices: the Consortium and the Order build in pairs, on a jig or against a mirror,
and carry even counts only; the Commune grows, and a grown ring has however many segments
it grew; the Directorate grows regimented, and carries odd counts only — the one lattice on
which no facet has a facet opposite it. The ceilings are 12, 14, 15, 16, ordered as the
edges are, and they are not one judgement: the Order's twelve is a judgement on silhouette,
the coarsest polygon its largest bodies may show at the rim; the Commune's sixteen is where
gate 6 puts the roundest navy's ("What the rule costs", below); and the Directorate's
fifteen and the Consortium's fourteen are the odd step and the even step under it, so the
ladder holds at the rim as it does at every radius from two metres. Every one is under
three's default of 32 radial segments, which is the smooth render Block 1 refuses; the law
names no angle, and none is claimed. A navy reaches its ceiling where its curve does — the
Commune at 3.70 m of radius, the Directorate at 4.46, the Consortium at 5.17 and the Order
at 5.25 — and above that every rim it cuts is the same polygon. The floors
are what the smallest parts land on, since at a metre and a half of edge or more the rule
rounds everything under half a metre of radius to the floor: a six-plate drum, a five-fold
stalk, a five-sided spine, a four-facet blade.

**What the two views see.** The conn view shades three's primitives smooth, so a facet
shows there as silhouette and not as a face: the count is what the eye reads at the rim of
a drum or a pod, at every size, and it is what the edges and ceilings above are argued on.
The Knights are the exception, their hulls since #2255 and their yards since #2258: each facet carries its own
normal and shows as a face ([the finish](#the-knights-hull-finish--spec-2255)).
The chart bakes the geometry into a height map and its relief draws a facet as a band of
its own shade, but only where the band spans cells: at the maps' 4 px/m a hull's facet
under half a metre is two pixels and a gradient, and at 1.5 px/m only a structure's facet
over about 1.3 m registers ([graphics-standards.md](graphics-standards.md) §6). So the
chart is what the panel bands answer to, and the floors sit where its smallest parts land.

**Consortium.** "No curve unless a pressure vessel demanded it" ([factions.md](factions.md))
ranks the Klaxon's curves third of four — rounder only than the Order's planes — so its
edge is the third rung, two and a half metres, and its detail is on its boxes rather than
in its curves. At the rim a Consortium drum is a rectangle bent round in a few flat plates,
and that is what the approved Bulwark showed at the pass, before #2030 redrew it: its turret
ring was sixteen-sided at 12 m of radius and its shrouds twelve at 5 m, and this edge kept
the shrouds, brought the ring to fourteen and its ballast from twelve to ten, and cut its
guns and stacks — ten-sided at 1.7–2.6 m, the finest thing on the hull and a finer plate
than the rest of it carried — to the six-plate drum a small vessel is.
Six is the least a drum reads as a drum rather than a
box, and the Klaxon's boxes are boxes. Fourteen is the ceiling, the even step under the
Directorate's fifteen so the ladder holds at the rim; it was sixteen, the turret ring's own
count, until the Commune's ceiling came down for gate 6 ("What the rule costs", below). A
fourteen-gon is still a polygon at the rim. The move put eleven rings off the rule that
sixteen kept — the Bulwark's turret ring, the Derrick's barbette ring, the Beacon's four drum
hoops, the Bio-reactor's holdfast mat and slab kerb and the Vent-tap's apron, clamp ring and
manifold ring — and the pass brought them to fourteen with the rest. The approved drums
above them were the shared kinds' pressure vessels — the
Corvette's and the Cruiser's cylinders and caps at twenty-eight on 3.5–4.4 m of radius, the
Light Scout's hull and shroud at twenty — their ballast drums at eighteen and twenty, the
Corvette's and the Cruiser's shrouds and the Derrick's deck scuff at twenty-four, the
Foundry's tanks at eighteen and the Bastion's dome ribs at thirty-six, and the pass brought
every one of them to fourteen or under. Plates go on in pairs, so the step is two: on an
even count the crown and the keel are alike — both the middle of a plate at 6, 10 and 14,
both a seam at 8 and 12 —
and the two flanks mirror; on an odd count neither is the middle of anything and the drum
reads as leaning, which is the Directorate's language and not this one. Until the pass the
hulls' drums carried even counts and no odd one — 6 to 16 on the Bulwark and the Tender
(the Bulwark 8, 10, 12 and 16; the Tender 6 to 12), 18 to 28 on the shared kinds' vessels
and the Derrick's scuff; the odd counts were the r184 structure passes' — nine on the
Bastion's ballast drums, the Refinery's silos, caps and ballast and the Turret's mount
drum, seven on the Refinery's crusher stack — and a few five-sided wheel tubes and cables
under 0.2 m of radius. The one section is four, a square: it keeps the wedge noses of the
Spark and the shared kinds (`kit.mjs` `cyl`, "the Klaxon's nose") and five cables on the
Gantry, the Bastion and the Slipway, which at 0.3–1 m of radius read the same at four as at
six. What the pass moved besides a count, it moved for a plate where a vertex had been:
a six-plate drum laid along a keel carries a plate on its crown and its keel, an apothem
in from where a twelve-gon's vertex reached, so the Beacon's and the Caisson's ballast
blisters rose 0.17 and 0.27 m to meet the box over them, the Caisson's and the Spark's
plant saddles are drawn up to their drum's keel, the Furnace's pipe runs lie 0.07 m lower
on its deck and its valve hubs start as much further aft on their header, the Gantry's
gate hinge lies against the gate by its plate, and the Chorister's crown rivets came down
with the crown. On the Bastion the fourteen-sided skirt's skin sits up to 3.5 m from the
ten-gon's, so all ten portholes are seated on it (five were, since #907) and the seventh
is re-cut 0.4 rad round the skirt, since seated at its own station it stood 5 m into a
ballast tank; its six ribs, seven segments over the half turn, are set out by the sag of
such a chord, a fortieth of its radius (0.063 of the file's unit, 3.2 m), so each is flush
with the dome at its chords and up to 2.8 m clear of its facets at its vertices, where
the file's sat 1.15 m into it. On the Bio-reactor the six run lights, a sixth of a turn apart, are dropped
onto the fourteen-sided kerb, which has a chord under four of them; on the Vent Tap the
ember is drawn at the rim's own 12 to rest in the fourteen-sided mouth, the Order's answer
on its tap. The Bastion's crane cable and the Gantry's and the Slipway's kit cables keep
their four. Panels run from three-quarters of a metre to two. A rivet head reads 0.6–0.8 m from above
and a cable or a dog wheel less, and the Klaxon rivets its plates rather than building a
hull out of rivets, so a median part under three-quarters of a metre is a hull of fittings
and no plate; and a plate two metres on a side is the largest a patch is before a seam
crosses it. "Riveted, patchworked" is half the unlit parts on a hull being fittings under
two metres — rivets, knuckles, dogging wheels, seams, ports — and "over-engineered" is the
plates over them being small too. The panel pass brought the thirteen Consortium models
outside the bands inside them — `node tools/hull-models/facets.mjs bathyarch` names none, the
hulls at 0.9–1.6 m and the structures at 3.1–5.5 — with the three divisions the measure sees
and nothing else: plates of a finish other than the one under them laid over a deck or a slab,
0.63–2.4 m on a side on a hull and 3–4.4 m on a structure, 0.2–0.26 m proud on a hull and up
to 5.2 m tall on the Vent Tap, whose apron lies 2.6 m under the seabed; seams standing proud
across a deck; dogged hatches, and on the structures kerb posts, kerbs and anchor blocks; 314
fittings, 366 parts, all but the Vent Tap's four foot plates seated on the plate under their
station (`factions/bathyarch.mjs`, "Panels"). They lie where a plate
was bare: the shared kinds', the Tender's and the Chorister's decks, the Submersible's hull
plates and tank crowns, the Bastion's foundation between its skirt and its rim, the Refinery's
yard, the Foundry's step and roof, the Turret's raft ring and the Vent Tap's apron. The Beacon,
the one hull under the band, kept its eighty-six rivets and bolts and took twenty-two plates, seams
and hatches over them, since the floor is what a hull whose median is a rivet fails. No plate
was split in its own finish, no part moved, no lamp added; each script's header says what its
model took and where.

**Commune.** "Grown, so nothing is quite regular" (`factions/pelagia.mjs`); "organic,
curved"; "growth rings". A grown thing adds the same increment whatever its size — a growth
ring is the width it is on a bud and on a bladder — which is exactly what a chord rule says,
so this is the navy where the rule is most literally the law, and the roundest navy takes
the finest edge, a metre and a half: the Sower's ribs, bud, stem and seed pods and the
Spinner's sacs are cut between one and two metres a facet, and its bladder and pod carry
the same counts on a bigger body at two to three and a half, which is the count language
the rule replaces. Any count, so the step is one: no jig closes a grown ring in pairs. The
Bower's and the Blight's stalks were seven-sided before the rule and are cut to its count
now, five on both. Five is the floor, the
living number — five petals, five arms, the Harvester's tendrils — the count a stalk shares
with a Directorate spine under a metre and a third of radius, the lattice above it being
where the two part. Sixteen is the ceiling, the roundest rim in the roster, and it is
sixteen rather than twenty-four or thirty for gate 6 ("What the rule costs", below): the
navy's structures are orbs, an orb's triangles go as the square of its count, and sixteen is
the first ceiling under the budget. No sections,
because nothing grown is a prism; a quill is a thorn, cut on the floor. The rule did not
reach a table, an orb whose every vertex was its export's own (`grownBody`, which #2028
retired with its last caller): re-cutting one is a different hull with a screenshot of its
own, so the measure named it and the pass left it. The Light Scout's, the Corvette's, the Cruiser's and the
Harvester's bodies were tables until #2028 rebuilt them to the silhouette law, as lathes
cut at the rule, and the Bower's formula with them; no committed hull carries one now.
The pass asks the rule through `pelagia.cut`, and
not at a part's radius: almost every Commune part is pressed by its node, and the measure
reads a pressed ring by the chord it draws, shorter than the circle's at the major radius,
so `cut` builds each candidate, presses it as its placement will and reads it back through
the measure's own reader until the counts hold. Three tubes it cannot settle — two of the
Harvester's growth rings and one of the Foundry's lobe rings, pressed so that at one count
the chord reads a step over the rule and at the next a step under — are built at the last
and named with the tables, nine rings in all; the Bastion's press (#960) adds its three
standpipe flanges' tubes, flat rings stood in a vertical plane that read 8 at 7 and 7 at 8
under it, built at 7, twelve in all. Since #2028 rebuilt the four tabled hulls and the Harvester's
two tubes with them, `node tools/hull-models/facets.mjs pelagia --parts` names four: the three
flanges and the Foundry's lobe ring. The same press re-cut `ring_knot_7`'s meridian from
fourteen a turn to twelve, which settles. The kit's capsule draws its meridian as two
quarter turns of one count, so where the rule's half-turn share is odd no capsule meets it
and the cap takes the segment over, the Order's reading; the Commune's twenty-nine landed
on even shares and none is named. Besides a count the pass moved what the coarser rounds
left standing off: the Bastion's eight ports are seated on the dome along the ray from
its centre (`portLights` `on`), 0.3 up from the file's stations, where three of them lay
in the lowest growth ring in the file itself and five did once that ring sat on the dome's
rows; its growth rings sit on the dome's four rows rather
than the sphere between them (`domeRings` `dome`), its three veins are set out by a fifth
of their own chord's sag (`domeArcs` `sag`) where a two-segment vein's chord dipped under
the dome's skin between its vertices and the first showed nothing from above — its ribs
and pipes stay at the file's radius, a band's chords sinking into an opaque dome being
nothing the eye sees — the Foundry's veins by their whole sag, the Foundry's
second vein is swept from R 2.306 to 2.34 to show again and its third in from 2.228 to
2.17 to lie on its lobe again, the Turret's recoil ribs are
sized to the root they band (`grownBarrel` `fit`), the Refinery's silo hoops hug their
sixteen-sided drums at 1.0 where 0.97 buried them, the Vent Tap's ember takes r 12 and its
lamp housings the crown flat's shortfall as the Consortium's did, the Bower's bed marks
are seated on its regenerated hull, the Glider's tail knuckle moves 0.13 m aft to keep
the stern at 27.5 and its fluke's hinge comes down 0.24 m onto it, the Veil's eight gill
slits stand 0.05 further out of mounds that filled to their spheres, and the Light Scout's
two flank marks grow from 0.035 to 0.042 — the one lamp the pass resized, because at the
rule's five by three a 0.035 bud owned 0.19 m² from above and a mark that can face up takes
no residual audit line ("Glow encodes loudness", above); #2028's rebuild has since given
that hull three seated buds in their place. Seven files fit a hair differently once their rounds moved — the Foundry
is 1.1 % smaller in metres and the Veil 1.3, the rest under 0.6 — and two more now assert
their fit. Panels run a metre and a half to five: a Commune hull is few, large
parts — a leaf is one plate, a pod one orb, a fin one membrane — so its median part from
above is bigger than its facet says. The two grown navies swap places between the facet
column and the panel column, and that is the difference between a pod and a crab. The
panel pass (#919, the sixth instalment) brought the five Commune models outside the bands
inside them — `node tools/hull-models/facets.mjs pelagia` names none, the hulls at
1.5–4.3 m and the structures at 4.5–12.9 — with the two divisions a grown hull has and
nothing else: a nub, a bud, a knot or a mat standing proud of the skin it grew from, in its
own finish or the skin's, and a growth ring round a drum where it grew (`factions/pelagia.mjs`
`grownNubs`, `drumRings`); 94 fittings, each model's the least its band needs and two or
three more, cut toward the band's floor, every one seated on the part it grew from, no lamp
added or moved, no part moved, no plate split in its own finish. The Submersible's rings
are knotted, twelve dark knots in the upper quarters and one nub on the port bow,
1.35–2.2 m, where the hoops leave 1.3 m of skin between them and no ring would fit; three
of the Bastion's four rings carry twenty knots of 2.7–4.6 m — not the third, whose knots
fell between its ports and read as beads, and not at the ribs' crossings, since the ribs
run inside the dome below the second ring; the Foundry's eight lobes bud, twelve pale buds
of 2.6–4 m; the Refinery's roof and stacks ring, two half rings and one a stack, and two of
its silos' lowest rings knot. The Bower, the one Commune hull under the band — the bed is
one part and its stalks, slits and breathing lines fifty-five of 0.25–1.4 m² — grows
forty-three algae mats of 1.2–2 m over its back about six centres, the three aft ones running
together, in the ridge finish the
lobes' darker skin wears,
since its block keeps it nearly black at rest and its paler nubs for the brood pouches —
the way the Beacon took plates over its rivets: a hull of fittings lifts its median only
with more parts over the floor than it has under it, and a mat the rule cuts on its floor,
a pentagon of three rows, shows 1.78 r² of plan, under the band's 2.25 m² below 1.12 m of
radius. Each script's header says what its model took and where.

**Directorate.** "Spiked, insectoid, segmented crustacean forms"; "symmetric in body, never in detail;
everything is regimented" ([factions.md](factions.md)). The facet is a segment of shell,
two metres — the second rung, a shell being rounder than plate and harder than a pod — and
the Dredge's mandibles and claw and the Precentor's dome are cut at 1.6–2.2 m a facet. Odd
counts only, so the step is two from one: a regular polygon with an odd count has no facet
opposite a facet and mirror lines only through a vertex and the far edge's middle, so laid
on the hull's axis with a vertex to starboard, as the kit's `cyl` lays it, it mirrors crown
to keel and never port to starboard, the law's own axis — "asymmetric in detail" in
one shape — and both approved hulls with a dorsal rank cut every spine five-sided. The pass
lays every odd ring so and never turns one a quarter facet, which would put a vertex on
the crown and mirror it across the keel line. Five is the floor. Fifteen is the ceiling,
the odd step under the Commune's sixteen and over the Consortium's fourteen. It was
twenty-one until the Commune's came down for gate 6: at twenty-one this navy fit the
budget, 106.7 k of the roughly 112 k for its own force on screen ("What the rule costs"),
and it came down for the order alone, since a ceiling over the roundest navy's would say a
shell is rounder than a pod. Two sections. Five keeps a count: every five-sided spike at any size
— the spine is a pentagon the way the Order's spar is a diamond, where the lattice alone
would cut the Bastion's anchor claws at seven metres of base to fifteen — and with them
nine pentagonal torus rings and tubes on the structures, the Bastion's seam rings, lips and
pipes, the Turret's collar and the Foundry's launch mouth, which pass as pentagons. Four is
a section by count and by part, the third of the three readings #919 put to the owner:
`{ turn: 4, parts: [...] }` names a `rostrum`, a `head_shield`, a `spike`, a `dspike`, a
`tooth`, a `mandible` and a `dog`, and `keeps` reads them as tokens of the node's name, so
`dspike_p3` is a `dspike` and `tergite_spine_0` is no `spike`. Of the navy's 118 four-sided
rings it keeps 59: the Corvette's and the Light Scout's rostra and the Cruiser's head
shield, which the module's own `wedgeRostrum` cut four-sided (only the Corvette calls it
since #2075: the Light Scout's rostrum is a five-sided pin, `rostrum`'s, and the Cruiser has
no head shield); the Submersible's rostrum, the Cruiser's sixteen dorsal spikes and the
Submersible's nine, which `spikes` cut (the Cruiser's sixteen, four-sided still, are
`spineRank`'s since #2075 rebuilt it on the tergite vocabulary, and no hull calls `spikes`); the
Harvester's six mill teeth and the Refinery's eight; the Submersible's two mandibles, the
Bastion's four and the Foundry's two; and the Verger's eight hatch dogs (the Submersible's
were its export's until #2027 rebuilt the hull on the tergite vocabulary: its rostrum and
every spine are five-sided now, and it has no mandible). The other 59 were
a builder's default and go to the rule: the Corvette's five ridges (five dorsal spines
since #2026 rebuilt the hull, still five-sided) and the Light Scout's two, the
Harvester's four nubs, seven skirt tips and two claw tips (eight skirt tips since #2027 redrew
the hull with four skirts a side, and eight oar looms, all five-sided), the Turret's three antennae, the
Lure's plectrum, the Foundry's four finials, the Slipway's three cables, and twenty-eight
square tubes on the Refinery's silo seams, the Foundry's tergite and stern seams and the
Turret's barbs, skirt and flange — forty-seven to the floor, a five-sided point or pipe for
a four-sided one, and twelve to seven, the finials, seven of the Foundry's seam tubes and
the Turret's skirt. A square beak stays a square beak at any size — the Cruiser's head
shield at 11.5 m of radius, as that hull was drawn until #2075, where the rule says fifteen — which is what the reading was
chosen for; four on every part would have kept the tubes and cables with the beaks, and no
section would have made the beaks near-round cones, the Corvette's rostrum a thirteen at
the 4.0 m of radius it had until #2026, 3.5 m drawn 1.15 wide (a five at the 1.7 m it has
since).
The keels'
seven is a builder's default on four hulls and not a
section; the plates' twelve is one count on every size of tergite, and an even one; both
are the rule's to re-cut. The pass (#919, the fifth instalment) binds the rule the Commune's
way: `directorate.cut` settles every count on what the measure reads back off the part as its
node presses it — a hull's tergite was a unit orb drawn 17 × 10 × 26 m until #2268, and a count asked at its
major radius lands off the odd lattice as often as not — and every builder asks it, so a
count a script still names is kept only as a section, read through the measure's own
`isSection`, and is an error otherwise. Those tergites settled at fifteen from 4.5 m of radius
round and seven down (the half-turn share of fifteen rounds down; the Treble's at nine and
eleven by five), the keels at eleven, the rostra from five to fifteen by their radius, and
every six and eight that was a builder's default — limbs, hydrophones, booms, mandibles,
guns, collars, ducts, the Slipway's legs, pylons and launch mandibles — goes to the rule; the
fives stay, the torus tubes' among them (`torusOf`, and the kit's `launchMouth` for the
Foundry's mouth: the Bastion's seam rings, lips, pipes and flanges, the turret's collar and the
Foundry's launch mouth keep their pentagon tubes while their rings go to the rule). The
measure named eight of the navy's 1,477 rings, all one reading: the capsule meridians of the
Verger's, the Bastion's and the Foundry's ballast tanks, the Foundry's hull in progress and
the turret's pod, where the rule's half-turn share is odd and a capsule draws an even count,
built a segment over as the Order's are; read cap by cap since #1371, only the Verger's two
are named.
**The lapped plate is an exception to the share, and so is the Thurible's shield (#2268).** A
part-turn takes its share of the count, so an orb's back, a half turn, is seven. A lapped
plate (`lappedShell`) is no ring, and the measure reads none on it; its back is cut as one run
from rim to rim at the rule's own count for a run that long, odd, five to fifteen: fifteen
across the Thurible's plates where the share gives seven, and five across the Treble's. Its
underside is cut at the same stations, so the wall under its lip stands plumb. The crescent
shield goes past the ceiling, 29 from corner to corner (`crescentShield` `across`): its fore
edge is that hull's bow in plan, 106 m round, and at fifteen it ran in straights of 3.6 to
12.6 m. Both are the curve of the frame the owner picked on 23 December 2026
([issue-2248](screenshots/issue-2248/README.md)), and neither is a count a ring may take.
What the coarser rounds left standing off was reseated through the builders:
the Cantor's forty-two hydrophone spines rooted on its dome (`shellSpines` `on`), its
twenty-two photophores grown from shell and foot (`on`), its second ballast pipe stood on the
collar (`standpipes` `on`, 4 m out along its bearing, its inboard side let up to 1.6 m into a
shell plate and 1.0 m into the dome, as the file's first pipe runs 1.8 m into the same plate), the
turret's two marks, the
Bastion's four lamps (two grown from their tiers, one lowered, one swung off its rib) and
the Foundry's ten lamps grown from their plates (`on`) and one bay guide stepped aft, the
Harvester's flank dome and the Submersible's third port lamp seated, the Vent Tap's ember at
its rim's own radius; the Refinery's
crusher cowl takes the rule's fifteen by four and its maw's cells were re-chosen on that
grid. Six fits moved a hair (the turret, the Cantor, the Bastion, the Foundry, the
Harvester, the Vent Tap) and two more now assert theirs. Panels run one to three metres, argued from what the measure
counts, which is unlit parts. The navy's unlit vocabulary is plates and seams, which are
wide, and spines, limbs, dogs and teeth — a spine 2–3 m on a side from above, a limb about
two — and "spiked, insectoid, many-limbed" is three of the law's four words for the small
parts against one, "segmented", for the wide. A hull whose median unlit part is under three
metres carries at least as many spikes and limbs as plates and seams; one whose median is a
plate is the segmented half of the law without the spiked half. The Dredge, this rule's own
facet reference, reads 5.2 m: its block asks for five wide overlapping tergites and it has
them, with five spines, a claw and a boom and no limbs, so under Block 2 it gains limbs or
spines at the pass — its rows of small points are photophores, livery
([style-neon-noir.md](style-neon-noir.md)), which the metric drops (the limbs came with the
model #2027 redrew, four walking legs a side, and the model read a median edge of 2.15 m,
2.35 since #2248).
The panel pass (#919,
the seventh instalment) brought the seven models outside the bands inside them with spines
alone, 112 of them (`directorate.mjs` `spineRing`, `spineRank`), every one seated on the shell
or plate it grows from, no lamp added or moved, no part moved, no plan grown from above, and
every ring and rank a regimented rule, a station left ungrown wherever a lamp, a rib, a
dock, a tank, a spike, the hopper or a plate stands in its way, as `crown_spine_4` was
never grown. The Bastion's four tiers each carry a ring of spines on
the wall — twenty-one, seventeen, thirteen and nine stations, ten never grown — fifty in
all, 14–30 m² each; the Cantor's dome a fifth ring of fourteen at its foot, the thickest on it and the widest from above, 9–13 m²; the Foundry a second, smaller spike abaft five of its six, a ring of
seven round its stern spike and three round its outrigger's spike; the Bio-Reactor three more
mound spines on the spined side; the Dredge a second spine abaft and outboard of four of its
five, three stepped along the claw's arm as the boom's teeth are, and five teeth on the
scoop's lip; the Verger a pair of shoulder spines on each of its four aft plates; the
Submersible a fifth dorsal spike, six on the shoulders and three on the tail (those ten went
with the model #2027 redrew, which carries a spine on every plate's crest by its own rule
and read a median edge of 2.19 m until #2248). Every new part
on a hull shows 0.8–3.7 m², on a structure 7–30, so each median lands among parts the file
already had: the Cantor's at 2.59 m, 0.09 m above the band's floor — the parts either side
of its 6.25 m² are spines of the upper three rings and the quill's third segment at 5.8–7.6,
so fourteen new spines leave the median at 2.59 m, seventeen would move it to 2.63 and twenty
to 2.75, and only past twenty does it land on a new spine.

**Knights.** "Hard geometric facets that catch light no other
faction produces"; "crystalline"; "the only faction whose symmetry is exact"
([art-direction.md](art-direction.md)). Planes are the least curved of the four, so the
Order's edge is the top rung, three metres: the Responsory's blade lathed ten facets of
2.8 m at 4.6 m of radius until it was cut (#2273), and the Clarion's drive and emitter are
cut at 2.8–3.1. Even counts only, so the step is two: a regular polygon with an even count has a mirror line
every half facet, through opposite vertices and opposite edges alike, so laid on the hull's
axis it mirrors port to starboard — the law's own axis — however the kit turns its first
vertex, and crown to keel besides; an odd ring mirrors on one axis only. Three parts are the
exception, by a turn on their nodes and not by their count: the Sentinel Turret's
emplacement frustum and the Sounding Spire's plinth and its cap are twelve-gons turned an
eighth of a turn, the turn the approved octagons had. An octagon mirrors at an eighth and a
twelve-gon does not — its reflection is itself turned fifteen degrees, half a facet, so one
side has a corner where the other has the middle of a flat — but the turned box is what
each model's footprint is measured by, and only that turn keeps the box and so the model's
size; the owner took the turn over a turret 2.3 % larger (9.1 % with a vertex on the axis)
and a Spire 3.3 % larger, knowingly. Four is the floor,
the blade's diamond. Four and six are the sections, and each keeps a count: four keeps
every spar, point and prism in the navy, and six every hexagonal prism — the horns, lips
and drives (the Clarion's horn carries 5.5 m faces and keeps), the stays, struts, pins,
pipes, masts and legs from 0.35 m of radius, where the lattice would say four, to 5.1 m,
where it would say ten, and on the structures the Refinery's silos at 18–27 m of radius, the
Foundry's wing halls at 33–40, the Bio-reactor's cistern and the Tocsin's bell and collars.
The pass added to that list what the approved files drew at five, seven, eight, ten and
sixteen sides and the Order cuts as its hexagon: its own pipes past 1.9 m — the Bastion's
standpipes at 5.1 m, the Spire's ballast pipes and the Foundry's standpipes at 3.2 and the
Refinery's transfer pipes at 2.3 — the Refinery's exhaust stacks and their tips at 4.5–5.1,
the Sentinel Turret's recoil struts at 1.0, and on the Bio-reactor the footprint slab at
44 m, the kerb round it at 40, and the three throat drums and the mouths in them
(`feed_throat`) at 3.8–5.4. One pipe is not on it: the Vent Tap's draw pipes are the shared
skeleton's, laid with a vertex on the crown for the lamps saddled there, and stay the
rule's eight at 3.5 m, since a hexagon laid the same way has a flat under those lamps. That
is by design: quartz is a hexagonal prism at a millimetre and at a metre, and a resonance
tower is a crystal the size of a building. On the Order, then, the rule is mostly its
sections — a hull here is diamonds and hexagons almost through — and the chord governs what
is neither: the rings, the pips, and the structures' drums, kerbs and collars wherever one
is not among the hexagons just named. Twelve is the ceiling, a dodecagon at the rim, a cut
stone; past it a ring is a wheel, and the Responsory's and the Antiphon's resonator rings,
twenty-eight-faceted until the pass, were its first cut: twelve round now, the crystal ring
inside the Responsory's ten. Panels run two to six metres: planes — a wing, a
fin, a spar — and the seams "the Order builds nothing bare" adds; `facets.mjs hadron` prints
the navy's median edge and each hull outside the band. The panel pass (#919, the eighth instalment) brought six of the seven Order models
outside the bands inside them with the one division the Order has — "fine ceramic panelling
over the whole hull, seams tight" (the Responsory's block): a straight seam of the finish the
plate under it is not, shadow across a pale wing, deck or hall,
0.4–0.5 m wide and 0.2 m proud on a hull, 2.6 m and 0.8 on the Slipway's halls, every one
laid on the plate under its own station and every pair mirrored to the digit
(`factions/hadron.mjs` `ceramicSeams`); and on the Sentinel Turret, whose flank is facets
and not plates, the facets made to show, a plate of alloy 10 by 6.5 m on each of the
eight nothing stands before (`facetPlates`), since the turned twelve-gon mirrors on no axis
and a mirrored few would lie on no facet. Forty-six seams and eight plates on six models:
the Antiphon four on its deck, three athwart and one along the keel between the after bays,
and three across each guard wing, the Offertory three on its deck a side, two athwart and
one along the coaming's outboard side, and two across each guard blade, the Reciter two along
each wing, the Responsory three across each, the Slipway eight across each hall's back between
its spines;
2.6–12 m² each on a hull, 32–36 a seam on the Slipway and 37–38 a plate on the Turret but
the one under its rail at 21, no part moved, no lamp added or moved, no plan grown from
above, and each script's header says where. The Versicle, the one Order hull under the band,
takes none: nine parts, two of them at 4 m² or over, so a median at the floor needs six more
at 4 m² each or five at 5.4, and its crown outside the spine is 0.6–1.4 m wide a side and
32 m² in all — one pair of panels on it reaches 4 m², five or six would plate most of it, and
a fitting past the crown's edge grows the plan the Offertory's cradles are cut to. It is left
and recorded — a call taken in the open, in #1053's Options — as the measure's own reading of
a 22 m craft: the band is the median of a hull whose fittings are a tenth of its plan, and on
a craft every fitting is.

**What the rule costs.** Since #1027, gate 6 ([graphics-standards.md](graphics-standards.md)
§6) allows 400 k triangles for forty berths of hulls and a dozen structures. The rule was
cut against the 250 k it allowed before, for five hulls and a dozen structures, and that
arithmetic is kept below as the record. That gate allowed
the conn view 250 k triangles on screen, the terrain heightfield and the own roster together,
and reserved 105 k of them for the environment props, as it still does. The heightfield is a 129 × 129 grid
on a 32 × 32-cell map, 32,768 triangles (`packages/frontend/src/game/perspectiveTerrain.ts`;
[three-layer-ocean.md](three-layer-ocean.md) measured the bare Ventfront scene at about
33 k), so the own force — five hulls and a dozen structures — has about 112 k, and an orb's
triangles go as the square of its count. Every round part rebuilt with its own constructor
at the count the rule gives it, the table costs: Consortium hulls 53.3 k → 40.9 k and
structures 16.6 k → 19.5 k by its facet pass, and 45.7 k and 23.3 k as built since its panel
pass dressed thirteen models; Commune hulls 47.6 k → 48.3 k and structures 35.2 k → 63.1 k, as
built since its facet pass (this rebuild had said 47.8 k and 62.4 k), and 50.3 k and 69.4 k
since its panel pass grew its five models outside the bands 94 fittings at the rule's
counts;
Directorate hulls 30.0 k → 33.6 k and structures 29.7 k → 35.1 k, as built since its facet
pass (this rebuild had said 33.5 k and 32.8 k, and 26.6 k for the structures before the
Refinery's rebuild), and 33.9 k and 35.9 k since its panel pass grew its seven models outside
the bands 112 spines, a five-sided cone of ten triangles each but the Submersible's ten,
four-sided and eight; Order hulls 9.9 k → 8.0 k
and structures 15.8 k → 12.1 k, the Order's as built since its facet pass, where this rebuild
had said 12.4 k before the pass cut its pipes, stacks and throat drums as hexagons, and 8.3 k
and 12.4 k since its panel pass laid fifty-four boxes of twelve triangles; the fourteen
props, under no rule, 4.3 k. The own force
the gate names, taken as a navy's eight structures, four more Turrets and its five largest
hulls, comes to 48.2 k for the Consortium since its panel pass (42.1 k before it), 116.3 k for the
Commune since its panel pass (108.0 k since its facet pass, 107.0 k projected) — over the
112 k by 4 k, where the fittings cost 8 k: a knot or a bud at the band's floor is an orb of a
hundred triangles at the rule's chord and a mat a few dozen, the five models need 83 of them
at the least and carry 94. A first cut's fittings on the five cost 12 k, about 6 k of it size
over the floor; cut toward it, the structures' thirty-four knots and buds still cost 6.3 k
against about 3.4 k at a hundred each, since from 3.8 m of radius the ceiling of sixteen
holds and eleven of them are 224 triangles still, so about 3 k of the 4 k over is size and
1 k the margin, and the ceiling's 5 k in hand covers the count and not that. The facet pass
called 120.3 k at a ceiling of seventeen still over and came down to sixteen for it, where
this pass records its sample over the same mark for a person instead: the probe is the
check, and whether a base so dressed may stand on screen is that person's call —
67.3 k for the Directorate since its panel pass
(66.3 k since its facet pass, 64.0 k before it) and 19.9 k for the Order since its panel
pass (18.9 k before it). That mix is one sample base and not a worst case —
nothing caps what a base builds, and a dozen Commune Slipways alone are 170 k — so the
probe, not this rebuild, is the check. The Commune's ceiling is the number gate 6 moved: at
twenty-four that dozen and five were 181.0 k, its eight structures alone 110.5 k; at
eighteen 126.6 k and at seventeen 120.3 k, still over; at sixteen 107.0 k, with about 5 k
in hand, the Slipway 7.8 k → 14.2 k and the Foundry 7.3 k → 12.1 k the costliest. The
Directorate's fifteen and the Consortium's fourteen followed for the order alone: at
twenty-one the Directorate's own force was 106.7 k and at sixteen the Consortium's 43.7 k,
both under the budget. Nothing else moves.

**The baseline, and the pass.** Measured by `node tools/hull-models/facets.mjs` on
`9502d0e`, before any of it is applied (the ring totals below are the measure's before it
read capsules; it reads them since `a36b87e`):

| Navy | Rings | Distinct counts a turn | 1.5–4 m radius: median (range) | Hull panel edge | Structure panel edge |
| --- | --- | --- | --- | --- | --- |
| Consortium | 1,119 | 15 | 10 (4–28) | 1.1 m | 8.2 m |
| Commune | 1,182 | 35 | 8 (4–22) | 2.9 m | 8.0 m |
| Directorate | 1,404 | 24 | 6 (4–14) | 2.0 m | 7.2 m |
| Knights | 598 | 16 | 4 (4–10) | 3.9 m | 9.4 m |

The table above was derived from the law and the reference hulls, never from that baseline
— where a paragraph above quotes a reference hull's cut, it is corroboration — and where the
two disagree the law wins. So the rule names 792 of the Consortium's 1,119 rings off it —
579 of the 787 on hulls, the drums that carry one count on every radius — 1,089 of the
Commune's 1,240 (452 of the 526 on hulls, six of them on the four ported `grownBody` bodies
the pass left; that builder is gone since #2028), 935 of the Directorate's 1,477 (516 of the
681 on hulls; its Refinery was rebuilt in #951), and 251 of the Order's 616, fourteen of them
on hulls, since an Order hull is sections almost through. The Order's pass leaves two of its
608, neither on a hull: the
Sentinel Turret's two pods' caps, a capsule's meridian at 5.1 m, where the rule's share of a
half turn is five and a capsule draws an even count; the Bastion's press (#960) re-cut its
twelve port lights from four by three to six by two, the orbs the rule asks at the 2.3 m
their pressed meridians draw, and they read on it. The Consortium's pass left none. The
Thurible built after it (#1440) put seven back, its seven cells' wells, eight a turn at
2.25 m where the rule reads six, since a well took its collar's count as a cap took its
can's. #2029 redrew that hull with collars 4 m across, which the rule cuts six, so
`node tools/hull-models/facets.mjs bathyarch` reads none of the navy's 1,492 rings off the
rule, and the navy carries seven distinct counts a turn where it carried fifteen. The Commune's
leaves twelve of its 1,428: the six on the four tables and six pressed tubes no count
settles on (the
Commune paragraph; the measure reads four of 1,530 since #2280 drew the fins' midribs,
every one of the four a pressed tube, and
fourteen counts a turn since #2028 rebuilt the Light Scout, the Corvette, the Cruiser, the
Harvester, the Abyssal Submersible, the Bower, the Chorister, the Acolyte, the Lure and the
Thurible: the Harvester's two went with its table
and two of the six tubes with those hulls), and the navy carries eighteen distinct counts a turn where it carried
thirty-five, every ring from 4 m of radius up on sixteen a turn but the tables' and the
part-turn arcs the measure reads a turn at a time. The Directorate's leaves eight of its
1,589 (the measure reads 1,562 since #2026 rebuilt the Corvette, #2027 the Thurible, the Lure, the Abyssal Submersible, the Verger, the Succentor, the Dredge and the Harvester, #2066 the Acolyte and the Precentor, #2248 laid a pale line along twenty-four lips, two rings each, and #2268 to #2271 lapped the fourteen hulls' plates, which are no rings), every one a capsule meridian on the odd share (the Directorate paragraph), and the
navy carries seventeen distinct counts a turn where it carried twenty-four. Since the
measure reads a capsule cap by cap (#1371), the Order's pods read on the rule and the
Directorate's eight capsule meridians are two, the Verger's tanks, whose caps of three
are a step over a quarter-turn share of two.
Outside the bands, before the panel pass: eight Consortium hulls (the five shared kinds, the Chorister
and the Tender at 2.2–3.9 m — the Corvette's 2.3 was 2.2 once the facet pass thinned its
drums — and the Beacon at 0.5) and five structures (the Vent Tap at 6.2 m, the Turret at
10.2, the Foundry at 15.7, the Refinery at 20.6 and the Bastion at 42.2), every one inside its
band since the Consortium's panel pass — the hulls at 0.9–1.6 m, the structures at 3.1–5.5;
two Commune hulls (the
Bower at 0.8 m, the Submersible at 7.3, 7.8 since the facet pass) and three structures (the
Refinery at 14.0 m, the Foundry at 15.7 and the Bastion at 31.4), every one inside its band
since the Commune's panel pass — the Bower at 1.7 m, the Submersible at 3.4, the structures
at 11.1–12.9 — and the Submersible over it and the Runner under it since #2280
([their finish](#the-communes-hull-finish--spec-2280)); three Directorate hulls (the
Verger, the Submersible and the Dredge, 4.0–5.2 m; 4.2–5.6 since the facet pass) and four
structures (the Cantor at 2.4 m, under the band, the Bio-Reactor at 8.1, the Foundry at 11.0
and the Bastion at 14.5), every one inside its band after the Directorate's panel pass — the
hulls at 1.6–2.6 m, the structures at 2.6–7.1 — but for the Submersible and the Verger, over
it from #2248 until the lapped plates of #2271 and #2270; five Order hulls
(the Versicle at 1.5 m; the Reciter, the Responsory, the Antiphon and the Offertory at
6.0–7.2 — the Responsory's block asks for fine ceramic panelling, so its 6.0, 6.4 until the
facet pass thinned its rings, is a finding
and not a doubt about the band, and the Reciter, at 6.1 m over eleven parts, is within one
part of the edge) and three structures (the Sentinel Turret at 4.5 m and the Slipway at 4.2
under the band, and the Bastion at 16.2 over it, 15.9 since the facet pass turned its plinth
to twelve). Every Bastion was among those structures, and three of the four Foundries. Since
the Order's panel pass every one of its models is inside its band but the Versicle — the four
hulls at 3.2–4.3 m, the Turret at 6.1 and the Slipway at 5.7, the Versicle at 1.5 still and
recorded (the Knights paragraph).
The pass that applied the table — the second half of #919 — is what brought those to the
one, one navy at a time, each under a `hull-reviewer` pass of its own; the table itself
moved no GLB.

The environment props (Block 4) carry no rule: "nothing manufactured" is the whole of their
law but for the dead-works variant's three, `env-wreck-hauler`, `env-dead-pipeline` and
`env-mining-rig`, which are manufactured, dead, and under no navy's table; a crag's drum is a table under its export's own jittered vertices, and a chord is a
gauge. The measure reads the fifteen and judges none.

## Block 3 — UNIT (one per generation)

Stats cited from [units.md](units.md). The Light Scout and Abyssal Submersible are
faction-bound; the other hulls compose with any faction block.

```text
UNIT — Light Scout (pair with Pelagia): tiny, very fast recon vessel,
fragile and nearly silent (SIG 6 idle). Sleek darting silhouette built for
kelp and thermal-vein cover; nearly black, navigation marks only.
```

```text
UNIT — Corvette (any faction): small fast-attack skirmisher (SIG 28
cruise). Compact aggressive silhouette, visible torpedo hardpoints; dim
accent running lights along the hull line.
```

The Commune's Corvette carries its hardpoints in membrane
([#2033](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2033)). Its eleven torpedo seeds wore `spore_pod`, the navy's palest
cladding, and on a lit sheet they outshone the seven running lights this block asks to be
dim. From [#2144](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2144) until #2280 they wore `algae_membrane`, the fins' value: 0.36 in
the chart's bake, a step over the sheath's 0.27, and in the conn view the hull's brightest
finish, so the fins rose to the seeds' register. The Cruiser's seeds stayed pale. The owner
picked membrane on built sheets on 13 December 2026, over dark seeds and one pale seed a
launcher, and accepted the pass the same day on the named GPU's frames, two hulls from
450 m ([issue-1637/gpu](screenshots/issue-1637/gpu/README.md#the-owners-calls-of-13-december)).
[#2280](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2280) put them in the navy's
bone with every other seed, accepted on 24 December 2026: the near-white is gone from the navy,
and a matte seed at 0.16 stands well under a running light
([The Commune's hull finish](#the-communes-hull-finish--spec-2280)).

```text
UNIT — Cruiser (any faction): heavy fleet anchor and command vessel (SIG 55
sustained with systems live). Large layered hull, prominent sensor arrays
and fixed hydrophone masts; sustained glow from vents, sensor arrays and
lit ports — this is a loud ship and it looks it.
```

Every navy fields these three kinds, and [factions.md](factions.md#silhouette-law)'s rule 3
asks more of them than of any other: drawn to one length, a navy's three overlap by 0.75 or
less, and each carries a plan feature the other two lack. Each navy's three features vary the
one part its own plan rule is about: the gear the Consortium's job hangs on the pressure
hull, the Commune's tail, the Directorate's reach and the Knights' instrument. So the part
that tells the class is the part that already tells the navy. A Light Scout, Corvette or
Cruiser prompt is the STYLE block, its navy's FACTION block, its UNIT block above and its
navy's SIZE CLASS block below. The feature is drawn inside the FACTION block's plan rule,
never as an exception to it.

```text
SIZE CLASS — Bathyarch Consortium: the three differ by the gear the job
hangs clear of the pressure hull, at one station each. Light Scout, at the
bow: a boxed sensor head on a straight boom, the head carried at least 4 m
ahead of the pressure hull and wider than the boom under it. Corvette,
amidships: a square-cornered sponson on each flank, standing at least 4 m
clear of the pressure hull, with the torpedo tubes racked on it. Cruiser,
at the stern: two screw tunnels, one on each quarter, square in plan, each
standing at least 4 m clear of the pressure hull, with open water on the
keel between them. The Light Scout and the Corvette drive one screw on the
keel. Neither the Corvette nor the Cruiser carries anything ahead of its
bow, and neither the Light Scout nor the Cruiser stands anything 4 m clear
of its flanks amidships.
```

```text
SIZE CLASS — Pelagia Commune: the three differ by the tail, what trails on
the keel. Light Scout: a swallow tail, the stern forked to two points with
open water on the keel between them. Corvette: a round fan fluke, the stern
closed in one round across the keel. Cruiser: a tail whip, one prong on the
keel with no fluke and no fork.
```

```text
SIZE CLASS — Abyssal Directorate: the three differ by the reach, what
stands ahead of the head. Light Scout: two bare whip antennae, each reaching
ahead of the head for a fifth of the hull's length or more, with no hand and
no spine on them. Corvette: two claws, each an arm out to an elbow and a
hand wider than its arm, with two fingers on the hand. Cruiser: two
hydrophone combs, each antenna a mast with a rank of five spines or more
down its outboard edge. Each reaches ahead with its own pair and neither of
the other two's.
```

```text
SIZE CLASS — Hadron Knights: the three differ by the instrument beside the
blade. Light Scout: a bar, one straight hydrophone bar at right angles to
the keel abaft amidships, standing clear of the blade on both sides and
drawn to a point at each end. Corvette: a fork, two straight tines parallel
to the keel, one each side of the bow, each carried clear of the blade on a
pylon with open water between tine and blade. Cruiser: a ring, one crystal
ring about the blade, carried clear of it on spokes, with open water
between ring and blade in every quarter. The band may rest on a post under
it where it crosses the blade, hidden from above; a post is no instrument.
The bar where it crosses the blade, each tine at its root and the ring's
band are at least 4 m across in plan. The bar's ends stand at least 4 m
clear of the blade, and the water between each tine and the blade, and
between the ring and the blade, is at least 4 m wide. The water is read
where it runs from instrument to blade: the corner where a pylon or the
band meets the blade is not counted. Each carries its own instrument and
neither of the other two's. The Cruiser's hull is no slimmer for its length
than the Corvette's.
```

Each feature is an argument about sound or depth, as the law asks of every rule:

- **The Consortium's gear moves aft as the hull grows louder.** The Light Scout, at SIG 6,
  holds its sensor head ahead of its own machinery. The Corvette hangs its torpedoes outside
  the vessel that buys its depth. The Cruiser, at SIG 55, shows the two screws that make it
  the loudest of the three.
  The owner set four readings on 8 December 2026
  ([#2029](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2029)). The Corvette's
  sponson is square-cornered, not equal-sided: as built it is 34 m by 5.85 m, since one as
  long as it is wide leaves the plan under the law's fill floor. Its tubes are racked on it,
  as the block now says, where it said "in". The Light Scout may bolt a saddle tank to each
  flank, 2.0 m clear as built, under the 4 m the block keeps for the Corvette. The Cruiser
  is one pressure hull, which is how the law's "a cylinder or a box" reads, with its two
  tunnels off the quarters. Its two lattice towers are the Cruiser block's "fixed hydrophone
  masts", which the law now lists among what may stand on a pressure hull.
  The owner set three more the same day, on the Chorister, the Abyssal Submersible and the
  Harvester. Any Consortium hull may bolt a saddle tank under 4 m to each flank, not the
  Light Scout alone: the Submersible's stand 1.6 m outboard. The Harvester's crusher is "a
  plant" in the law's sense and its hold trunk the low citadel, on a box hull whose crown
  flat is 9.2 m of a 23 m beam. The Chorister's stub wing may be square-cornered as the
  Corvette's sponson is, since the two plans overlap 0.59, under the 0.85 between kinds.
  And four on the last four hulls. The Thurible's head shield is a square-ended charge bank on
  each bow shoulder, 4.15 m clear, and its taper three square steps; its plan overlaps the
  Corvette's 0.77. The Lure's fan is five parallel boards on one beam at the stern, where the
  Cruiser carries its tunnels; the two overlap 0.79. The Acolyte keeps six jacks and six
  lamps, since the block's fore pair and its light on every other knee are the Directorate's
  rule. The Verger's four cohort bays are flank locks 4.15 m clear with their hatches facing
  up, alternating sides, where the block sets them into the belly.
- **The Commune's tail is what a hull that runs is driven by**, and the Commune runs rather
  than be heard. The fork is the fastest swimmer's, the round fluke the sprinter's, and the
  whip the tail of a leaf that glides.
- **The Directorate's reach says what the hull is for.** Its antennae are the Listening made
  visible ([factions.md](factions.md#silhouette-law)), and the scout's are a fifth of its
  length, twice the law's least. The skirmisher carries the pair that strikes. The command
  hull, which hears for the fleet at HYD 65 ([units.md](units.md)), carries the Cruiser
  block's "prominent sensor arrays and fixed hydrophone masts" as its combs.
  The owner set four readings of the Light Scout on 9 December 2026
  ([#2075](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2075)). Its accent is
  the long port whip, `antenna_p`: as built its point is 3 m ahead of the starboard's, 15.28 m
  and 12.28 m of reach. "Sleek" in the Light Scout block is read against the Corvette's share
  of beam, not as a slim body. The hull is 11.2 m in beam as built, 0.187 of its length, since
  a body 8.2 m across kept it in band but thinned the lead that keeps its nearest plan in its
  own navy. It carries a long head plate and four plates behind it, and three limb pairs swept
  forward: four pairs put the aft waist on the band's 35 % ceiling, and limbs swept aft read
  as the Commune's trailing parts. "Nearly black, navigation marks only" is read as the glow
  band: three lamp domes are the only light, and the plates keep the navy's livery, violet
  and trench chitin by turns. That reading gave them red lips, and they are pale since #2248.
  The owner set six readings of the Cruiser the same day, with its lit sheet and floor test
  in hand ([#2075](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2075)). Its
  accent is the long starboard stern mast, `antenna_aft_s`, 18 m as built against the port
  mast's 12 m. The combs stay a matched pair: one comb the larger was not taken. It carries
  six limb pairs swept forward, and not six nearly square to the keel, five or four. "Large
  layered hull" is eight plates, 27.8 m in beam as built, 0.21 of its length and not 0.18.
  The "fixed hydrophone masts" are four, the two combs and the two after masts. The
  "prominent sensor arrays" are the combs' spines and the nine whiskers, which stand on the
  shoulders inside the plan. `light_organ_strip` stays under the keel, since the issue keeps
  every lamp's name: as built it is 66 m long, and no map sees it. Accepted as built: no
  rostrum, seven tail blades, no keel spurs, no band ribs, and comb masts 0.6 m unequal,
  which is not the accent. A seventh reading followed its review: the light band down each
  flank stays, the starboard one begun 4.5 m aft of the port's and ended 2.3 m ahead of it
  as built. [factions.md](factions.md#silhouette-law) asks that the photophores be unpaired,
  and a run that differs in length and in both ends is read as meeting it, since the issue
  keeps both lamps' names. One band broken at a join, or ended a plate short, was not taken.
- **The Knights' instrument says what the hull does with sound.** A bar is a baseline, two
  hydrophones a known distance apart, and the scout listens across it. A fork brackets the
  bearing a strike hull fires down. A ring has no bearing: the command hull is loud all round.
  The 4 m is the law's own test: a part narrower than 4 m is under 2 px at the chart's
  floor, and an instrument a player cannot see tells no class. The Directorate's whips are
  thinner, and the law already reads that navy's reach off thin parts. The owner set two
  readings of the block on 8 December 2026
  ([#2032](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2032)). The 4 m of water
  is not counted in a corner: a ring about a pointed blade must cross it, and a pylon square
  to the keel would draw the scout's bar across the Corvette's blade ahead of amidships, so
  the pylon is raked. As built the Corvette's corner and the Cruiser's after one close to a
  point, and the Cruiser's forward one ends 2.0 m wide on the band's inner flat. The ring's
  band may rest on a post where it crosses the blade, so the band is whole from above.

The four blocks were recorded before the redraws that owe them
([#2032](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2032)). On 8 December
2026, with the Knights' three and the Consortium's three drawn, two of the twelve features
were not yet in a model. The Directorate's Light Scout was drawn later that day and its
Cruiser on 9 December, which leaves none:

| Navy | Drawn | Owed |
| --- | --- | --- |
| Consortium | all three, by [#2029](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2029): the head stands 4.5 m ahead of the hull on a 2.4 m boom, each sponson 4.95 m clear of the flank and each tunnel 4.4 m | none |
| Commune | all three, by [#2028](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2028) | none |
| Directorate | all three: the Corvette, by [#2026](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2026), and the Light Scout and the Cruiser, by [#2075](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2075). The scout's whips reach 15.28 m and 12.28 m ahead of the head on 60 m, and the Cruiser's combs 17.92 m and 17.32 m on 130 m, seven spines to a mast | none |
| Knights | all three, by [#2032](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2032): the bar is 4.40 m across where it crosses the blade, each tine 4.60 m at its root and the ring's band 4.44 m | none |

A feature is a noun a player can point at, not the whole of the difference. The 0.75 is
met by proportion as well, where a navy's three are drawn to different beams for their
length: the Commune's three are, and so are the Directorate's, at 0.187, 0.193 and 0.214 of
the length as built. The Consortium's Cruiser is broader for its length than its other two, and
of the Knights' only the Light Scout differs, as the paragraph below records. Each redraw names its feature in the hull script's header, as the
Commune's three do under "THE PLAN FEATURE THE OTHER TWO LACK". A feature is lacked by the other two
of the three, not by the navy: the Dredge carries a claw, the Verger a comb on its port
antenna, the Antiphon a ring, the Knights' Harvester a bar and the Gantry two screw shrouds.
Rule 3's 0.85 between kinds holds those apart. The Verger's comb is its accent, so with both antennae combed the
Cruiser's accent is another part, which its redraw's header names
([#2075](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2075)): as built, the longer of
its two after masts, `antenna_aft_s`, to starboard.

As built, the hull of the Knights' Light Scout is 6.4 m in beam on 60 m, the Corvette's 12.8 m
on 80 m and the Cruiser's 21.0 m on 130 m, the instrument aside: 0.107, 0.160 and 0.162 of the
length. The owner set that order on 8 December 2026
([#2032](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2032)): the heavy hull is no
slimmer for its length than the Corvette, so those two differ by fork and ring and overlap at
0.66.

```text
UNIT — Abyssal Submersible (pair with Directorate): mid-size deep-raiding
hull, 95 m, born to crush depth (Pressure Rating 3, SIG 22 idle). Heavy
segmented pressure carapace: a head plate with a closed, rounded prow and
four lapped shell plates behind it, deep in the belly, each coming out
narrow from under the plate ahead and flaring to a pale lip that stands
over the plate astern, its after corners drawn out to points, a waist and a
shadow at every join, then a jointed tail of three lapped segments drawn
down to a telson fan of three blades; a rostrum on the keel with one barb
off its starboard edge and none to port, and two unequal eyes on the head's
shoulders. Folded manipulator limbs: the foremost pair carried ahead of the
head, one either side of the rostrum with open water between, each a thin
arm out to an elbow, a forearm swelling to a club at the wrist and a claw
shut back from the wrist toward the head, the port one the crusher, its
club and its claw the larger; astern of them a rank of three down each
flank, paired across the keel, each an arm raised to an elbow standing
clear of the shell and a claw laid forward from the elbow and in toward the
hull. A spine on the crest of every plate and tail segment, leaning to port
and to starboard by turns, and a shorter spine on each shoulder of the head
and the four plates; marginal spines off the last plate and the tail at
different stations each side; a pressure keel under the carapace, its back
inside the plates' bellies. Dim red photophores. The Directorate's lie each
on one plate's skin, and its lips and its claws are edged pale and unlit;
another navy's has a fainter light along the plate rims, the tail joints,
the rostrum and the claws.
```

The block was amended in #2271 to the lapped plate the owner picked on #2248
([the target](screenshots/issue-2248/README.md)). The shoulder spines are new with it: a lapped
plate is one broad panel where an orb and its lip were two, and the hull's panels read past the
navy's band without them.

The block pairs the kind with the Directorate, and every navy fields it, composing the plan
with its own FACTION block ([factions.md](factions.md), "Silhouette law", rule 2). #2027
redrew the block and the Directorate's model to that law — the waist at every join, the pair
carried ahead of the head, one of them the crusher, and the rank with its elbows clear are
that navy's rule — and #2028 redrew the Commune's to its own: one smooth seed, the carapace as
growth rings inside the outline and the limbs as one pair of flippers. #2029 redrew the
Consortium's to its own: one black drum 19 m across, the carapace as five bands and two end
frames standing proud of it, and the limbs as one pair of boxed crane arms folded along the
bow quarters, 4.1 m clear of the forward end frame, the widest ring they lie beside. The
Knights' Submersible keeps the plan it was given: the heavy segmented pressure carapace and
the folded manipulator limbs, said its own way.

```text
UNIT — Harvester (any faction): industrial nodule-mining vessel (SIG 18
idle; mining follows the throttle, up to 68 at Overdrive). Wide cargo body,
external intake dredge gear, one work lamp hung under the bow on a short
mount, its face down at the floor the gear works; dim at rest — running
lights or marks along the hull, the dredge gear dark or marked no brighter,
the work lamp as the running lights — floodlit when it mines, the same
lamps brighter, which reads as its loud state.
```

The Harvester carries no faction lock, so each navy fields the block's plan in its own shape
language: the cargo, the external intake dredge gear and the light kept dim at rest,
composed with its FACTION block ([factions.md](factions.md), "Silhouette law", rule 2). The
Knights' was redrawn to that law by #2031, and "wide cargo body" is the one phrase of the
block the law will not let that navy draw as written. The owner's reading, 10 December 2026
([#2031](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2031)): every Knights'
plan drawn with one wide solid cargo body measured nearest a Consortium hull, as the
approved box did, so the Knights carry the cargo in two hold-blades. As built
(`tools/hull-models/hulls/harvester-hadron.mjs`): a slim keel blade the whole length, 8.0 m
in beam at its widest; a hold-blade each side of it amidships, exactly mirrored, swept 49°
aft to a tip chord 15 m off the keel, 30 m across the two and 2.2 m deep, with one cargo bay
on each, a dark well under an alloy coaming. The dredge gear is the navy's instrument, a
bar: a cutter bar across the bow, 22 m from point to point and 4.0 m across, where the
blade it crosses is 4.8 m in beam, with nine unlit crystal teeth ahead of it pitched down,
an alloy brace each side and a dark intake throat each side from the bar into the blade.
It is told from the Light Scout's hydrophone bar by its station and its comb: on the bow
and not abaft amidships, its ends short and alloy, the teeth standing ahead of it. A
control prism on the crown, a fin and the drive's crystal point complete it. The body is
pale alloy; shadow indigo is the bay floors, the control prism, the spine's ridge and the
intakes; crystal is the teeth and the drive. Three running lights: one along each
hold-blade and one on the spine astern, the dredge gear dark.

The work lamp is the owner's pick of 20 December 2026
([#2197](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2197);
[art-direction.md](art-direction.md#a-harvesters-work-light)). On all four it is one lit
part, `work_lamp`, 1.2 to 1.4 m across. It burns in the hull's own lamp ink at its running
lights' strength, its underside faces the floor, and its mount is unlit. On three it hangs
on the keel line under the bow. The Consortium's hangs beside the bow, by the owner's call
of 20 December 2026: "hang the Consortium's lamp where it shows from above". That hull's
bow plate is 13.8 m across at the lamp's station, and its belt and arms lie over the keel
line ahead of it, so a lamp under its bow showed nothing from straight above and 0.4 m² at
most at the Home camera's pitch. "Under the
bow" is the one phrase of the block this navy does not draw as written. Each navy hangs it
its own way:

- **Consortium**: an amber lamp box on a grey bracket under the head of a grey box-girder
  boom, which stands 2.9 m out of the bow plate's starboard flank, 1 m abaft the bow face,
  just above the hull's axis. The boom is the hull's one accent.
- **Commune**: a bulb on a short stalk grown from the pod's skin under the nose, 2 m below
  the dredge fan's back edge.
- **Directorate**: a photophore dome seated in a chitin socket under the mill's housing.
- **Knights**: a crystal cut to a table under a four-sided alloy yoke on the keel blade's
  lower edge, abaft the cutter bar.

On the Commune's, the Directorate's and the Knights' nothing of it shows from above, so no
map and no outline moves, and each script's header records it as a residual audit line
([Glow encodes loudness](#glow-encodes-loudness)). The Consortium's shows 1.15 m² of its
top from above: its four maps carry the boom and the lamp, gate 3 counts the lamp with the
running lights, and its header carries no audit line. On all four it hangs above the
hull's lowest point and inside its beam, so no model is deeper or wider.

```text
UNIT — Chorister (pair with Directorate): the cohort hull, 50 m — the
shortest and cheapest hull in the roster, grown chitin over a pressure
bladder (SIG 16 idle, 24 cruise). Three lapped plates, the middle one the
widest and the longest, each coming out narrow from under the plate ahead
and flaring to a pale lip that stands over the plate astern, its after
corners drawn out to points; the last plate the smallest, so the stern
ends in its two points and the telson between them. The bladder shows
through the middle plate as a paler dome, bedded in its open back clear of
both joins. A rostrum, a telson, folded walking limbs, one small dorsal
spine-gun off the centreline. An antenna reaches ahead of the head either side of the
rostrum, with open water between them: a bare feeler off each shoulder of
the head plate, the two a matched pair. Dim: a short row of photophores
along one flank and one on the other, in a pattern that repeats on neither
side.
```

The block was amended in #2270 to the lapped plate the owner picked on #2248
([the target](screenshots/issue-2248/README.md)): the three segments are three plates, the last
drawn small so the stern ends in points, and the seams between them went with the orbs. The
two tail spines the model carried, which the block never named, went too: the last plate's
drawn corners stand where they lay.

The Chorister carries no faction lock, so a navy rendering for one fields it in its own
shape language: the same cohort plan — three segments over the bladder, the rostrum, the
spine-gun, the limbs — composed with that navy's FACTION block, with only the light kept
dim. #2027 added the antennae to the block and redrew the Directorate's model to
[factions.md](factions.md)'s silhouette law. The forked reach is that navy's rule, so the
antennae are the Directorate's alone and no other navy's Chorister grows them. #2028 redrew
the Commune's to its own law: one smooth seed, bluff at the bow, the three segments as growth
rings round it with the bladder showing through the middle one, the rostrum and the telson
its own two points, and the limbs as one pair of fins abaft the bladder. #2029 redrew the
Consortium's to its own: one pressure hull, the three segments as two sheaths of older plate
with the bare hull showing between them, the rostrum a ram, the telson its stern planes, and
the limbs as one jack-leg stowed on each stub wing, 4.05 m clear of the two frames that pass
it. The Knights' Chorister keeps the plan it was given. In value its dome is said the other
way round since #2033: the outer segments are pale alloy, the lightest value an Order plan
carries ([factions.md](factions.md), the Knights' value rule), so the crystal middle segment
is the dome and reads darker than they do, not paler. Since #2274 it wears the Knights' cut on
that plan. The outer segments are ridges, two facets a side from a knife chine to a crown. The
middle one is a single great stone with a girdle, eight crown facets and a paler flat table,
standing in the cage. The spine is a level rail of shadow indigo on each ridge that dies into
a point of the stone, and it carries the three lamps where they were. The guards, the canards
and the fin are ground blades.

```text
UNIT — Clarion (pair with Hadron Knights): the line hull, 90 m — the cone
made a ship, a longer hull built around a bow array (SIG 62 ahead, 6
astern; an energy weapon). A blade hull with a ridge down its back, widest
aft, bilaterally symmetric: two facets a side rise from a knife chine to a
crown on the keel line, and the joins between them sweep aft. Five cut
crystal stones stand along the crown, each six-sided with a point fore and
aft and a paler flat table, set in a channel of shadow indigo that runs on
to both ends. The bow flares into a six-facet horn, its mouth a throat of
shadow indigo with an emitter crystal standing out of it. Canards at the
bow and swept guard wings aft, each ground from a ridge to its leading
edge, with one long crystal stone along
each wing tip; a thin raked fin above and a raked keel blade below. Lit at
the horn's lip and along
six seams over the horn's back and shoulders, dark astern but for one
mark — louder than a Corvette in front, quieter behind.
```

### The rung's roster — one hull a navy at the Foundry, one behind the Slipway

The eight faction-locked hulls of [units.md](units.md) "The rung, and two hulls a navy"
(#436, #461). Each is one navy's and never another's, so each prompt names its faction
block — there is no "any faction" here — and each transcribes the entry's argument about
sound or depth, which is what the silhouette has to say at RTS distance: the Bulwark is a
slab that survives three torpedoes, the Precentor is only ears, the Cantus is a resonance
node on a hull, the Reciter is the Clarion's spine drawn out further still.

```text
UNIT — Tender (pair with Consortium): the repair hull, 85 m — a floating
workshop, not a warship (SIG 48 idle, +12 while welding; no weapon). One box
pressure hull, broad for its length, its chines chamfered, a blunt bow and
the after sixth drawn down to a square stern face, with two shrouded screws
abreast abaft it between four stern fins. Off the starboard bow quarter and
nowhere else, the work stage: a square-cornered platform low on the flank,
standing at least 4 m clear of the pressure hull, with nothing to answer it
to port, because a hull in repair lies along one side. On the stage the two
welding bays with the plate in repair between them, and over it two derricks
stepped on the hull's shoulder, their booms swung out across the stage to a
hook on each end of the plate. On the crown a riveted workshop trunk
amidships, a turtleback narrower than the hull with a long skylight down its
back and two stacks on its after end, and a short sail ahead of it with a
plane a side; along the port shoulder a spare-plate rack, gas bottles, a
pump house and pipe runs. Sustained glow from the two welding bays and the
long skylight over the workshop, ten lit port boxes standing proud of the
trunk's walls under its shoulders, five a side, and a vent grating standing
proud of each stern shoulder ahead of the screws; floodlit when it works.
```

```text
UNIT — Bulwark (pair with Consortium): the heavy, 150 m — the loudest hull
in the game (SIG 70 idle, 75 cruise) and the widest beam of the rung. One
box pressure hull, a slab, its chines chamfered: a blunt ram bow drawn in
to a plough plate with five teeth that stand inside the bow's own width,
parallel flanks, a blunt stern drawn in a quarter of the beam. Standing off
each flank for four fifths of the hull's length, the armour: a standoff
skirt, one thick wall of riveted plate patchworked older-under-newer on its
outboard face, its head lower than the hull's crown, carried on five box
stays a side, with open water between the wall and the flank from end to
end — at least 4 m clear of the pressure hull, the water wider than the
wall is thick, and both ends of it open past the end stays — so the plan is
a slab between two bars, and the bars are the plate a torpedo is meant to
find. Nothing lies in that water but the stays: no blister, no pipe, no
tank under the turn of the hull shows in it. On the crown a low citadel in
three stepped armour tiers, each narrower than the one under it and the
lowest narrower than the hull and let into its shoulders, so that no deck
shows beside it; one enormous twin turret forward on the lowest tier (an
800 m gun), a sail aft out of the top tier with four stacks abaft it, and
three shrouded screws abreast under the stern abaft a heavy skeg, one
rudder abaft them. Nothing stands ahead of the teeth or off the stern.
Burning bright: floodlit tier tops and a row of floods along the head of
each skirt, lit ports boxed out of the top tier's walls and the sail's, six
raised vent gratings lit along the stern's lip and a bow lamp on the crown
over the plough — the loud state is the resting state.
```

```text
UNIT — Spinner (pair with Pelagia): the mine-layer, 55 m — a seed pod
(SIG 8 idle: quieter running than a Light Scout idling; no weapon). A
spindle swollen at the waist by the four mine sacs it carries, growth rings,
leaf pectorals and tail flukes, a spinneret at the bow. Nearly black:
navigation marks only and a dorsal vein that barely shows.
```

```text
UNIT — Sower (pair with Pelagia): the terraformer, 90 m — a leaf, the one
hull in the roster wider at the bow than at the waist (SIG 20 idle, 45
while seeding; no weapon; PR 2, grown for the water it plants). A broad flat
bloom-bed forward with radial ribs and pale seed pods, a pressure bladder
at the node, a narrow grown stem aft with a caudal fin. Dim accent veins
along the ribs and one lit bud at the node; the bloom flares when it seeds.
```

```text
UNIT — Precentor (pair with Directorate): the ears on the move, 60 m — a
hull that is only ears (SIG 12 idle; HYD 95, the cap; no weapon). Short
segmented body carrying a hydrophone array athwartships, so the plan is a
cross and the hull is broader than it is long amidships. Four lapped
plates, the third from the stern the widest and the longest, each coming
out narrow from under the plate ahead and flaring to a pale lip that
stands over the plate astern, its after corners drawn out to points, with
a waist at each of the three joins between them; the last plate the
smallest, so the stern ends in its two points and the telson between
them. The array is one slim boom across the widest plate, far slimmer
than any plate and standing well clear of the shell either side, so each
arm reads as a limb and the plates as the body: ranks of spines along the
boom, each spine laid over toward the bow so the rank is a comb from
above, the starboard rank one longer. A bare antenna reaches ahead of the
head off each shoulder of the head plate, one either side of a pin of a
rostrum on the keel, the two a matched pair with open water between them.
A studded listening dome bedded in the widest plate's open back, abaft
the boom and clear of both joins. Folded walking limbs, three a side, paired
across the keel, one pair to each plate but the boom's, swept forward and
standing clear of the shell, so with the array's arm a rank stands down
each flank. A telson astern. Nearly black: four photophores
in a pattern that repeats on neither side.
```

The block was amended in #2270 to the lapped plate the owner picked on #2248
([the target](screenshots/issue-2248/README.md)). The fourth waist went with the nose collar: a
lapped head ends in its own rounded nose. The dome lies on the boom's plate, where it lay
across a join and broke that join's pale line in two. And the limb rank is no longer counted
as four: the after limb stands beside the wider plate ahead of it and reads 3.4 m clear, so
the array's arm and two limbs are the three the law asks.

```text
UNIT — Dredge (pair with Directorate): the hull for the floor of the map,
120 m — the roster's only PR-4 entry (SIG 40 idle, 52 cruise). The Abyssal
Submersible's deep body with the Directorate's armour grown over it, and
it walks the floor it holds. Five wide lapped tergites with a spine off
each, every one coming out narrow from under the plate ahead and flaring
to a pale lip that stands over the plate astern, its after corners drawn
out to points, a waist and a shadow at each of the four joins; the
foremost comes out nearly as wide as its lip and closes in a short blunt
prow that lies on the scoop's deck behind the gullet. A scoop bow with a glowing
gullet in its mouth, and a mandible reaching ahead of it either side,
wide of the gullet, with open water between the two on the centreline:
each a single curved blade hooked in and down toward the floor, toothed
along its inner edge and never a claw's two fingers, three teeth on the
starboard jaw and two on the port, the starboard rank one longer and its
point the further ahead. Off the foremost plate, one great folded claw to
port and the dredge boom to starboard, each on an arm off the plate's
flank. Astern of them four walking legs down each flank, paired across
the keel, one pair to each plate behind the foremost, planted and splayed
as a crab stands: a thigh out from under the rim and up to a knee
standing above the rim and clear of the shell, and a shank down and out
to a foot below the keel, the pairs fanned fore and aft and never folded.
A hopper amidships lit around its throat. Sustained glow: rows of
photophores along every plate edge, each on its own plate's skin short of
the lip.
```

The block was amended in #2271 to the lapped plate the owner picked on #2248
([the target](screenshots/issue-2248/README.md)): the raised ridge across each plate's after
edge is that plate's lip now, and stands over the plate astern.

```text
UNIT — Cantus (pair with Hadron Knights): a resonance node on a hull, 80 m
— the Sounding Spire's grant made mobile (SIG 10 moving; 80 singing, in
every quarter; no weapon). A faceted lozenge blade with a low ridge down
its back, bilaterally symmetric, carrying an octahedral crystal amidships
in a four-strut alloy cradle. A level rail of shadow indigo along the crown
and no stones on it: the node is the stone. Guard blades aft, ground to an
edge above and below, a long crystal stone along each tip; a raked dorsal
fin, drive prism astern. Nearly black at rest —
the node's four ridges barely marked — because the node is the light when
it sings, and dark when it does not.
```

```text
UNIT — Reciter (pair with Hadron Knights): the precise one, 100 m — the
Clarion's forward spine drawn out further still into a lance (SIG 90 ahead,
9 astern; a 1,000 m gun). A long blade hull with a low ridge down its back,
two facets a side from a knife chine, and swept guard wings aft, each ground
thin from a ridge to its leading edge, with a crystal stone along its tip
and one lamp on a level seat inboard of it. Four pointed crystal stones are
set along the ridge in shadow indigo, each shorter than the one astern of
it, and the gun rail runs on from them the length of the lance to a muzzle
crystal; a raked fin above and a raked keel blade below. Lit from the bow
back and dark astern: the quarter it is loud in is the quarter it faces, and
the rail is the light.
```

### The transports — one a navy, and a hold

The four transports of [units.md](units.md) "The transports" (wave 1 of
[roster-plan.md](roster-plan.md), #501). What a transport's silhouette has to say at RTS
distance is *volume*: each is a hold with a drive, sized to the berths it carries, and the
lighting clause is the empty figure — a hold is heard as load, +3 SIG a berth, and the glow
budget is for the hull running home empty. None carries a weapon.

```text
UNIT — Freighter (pair with Consortium): the armoured hold, 160 m — six berths
of hull moved slowly and loudly and very hard to sink (SIG 30 idle, 50 cruise,
68 with a full hold; no weapon; 1,800 hull). One long slab-sided box pressure
hull in the Bulwark's riveted plate, its chines chamfered, blunt at the bow
and square at the stern, with the hold carried outside it: a hold gallery
bolted down each flank for half the hull's length, standing at least 4 m
clear of the pressure hull, each end of it chamfered back to the flank, so
the plan is a slab with one long shoulder a side and the shoulders are the
hold. Two great hold doors let into each gallery's outboard face, hinged at
the sill with hinge rails and dogging wheels, the forward door in newer plate
and the after in older, and nothing on a door standing outboard of the face.
A turtleback casing along the crown with a cargo hatch forward under two
crane gantries that stand inside the hull's beam, a sail aft with a plane a
side and two stacks abaft it, ballast tanks under the turn of the hull, and
four shrouded screws abreast under the stern abaft a heavy skeg, two rudders
abaft them. Nothing stands ahead of the bow or off the stern, and the flank
ahead of the galleries and abaft them carries plate and nothing else. Dim:
lit along the hold-door seams, the top seam of each door lying along its
gallery's roof where it shows from above, and at the sail's ports, with one
mark at the bow; floodlit when the doors open.
```

```text
UNIT — Drifter (pair with Commune): the quiet way in, 62 m — two berths of hull
at 90 m/s and SIG 10 (4 idle; 10 cruise; 16 with a full hold; no weapon; 300
hull). A slim seed-pod hull of grown shell, the two berths as a pair of
swelling bays amidships under valves of grown shell that open like a bivalve,
the membrane showing at their lips, a single muscle-drive fluke astern and
trim vanes rather than planes. Almost dark: a faint bioluminescent seam along
each bay, brightening only as it opens, and one navigation mark at the bow.
```

```text
UNIT — Verger (pair with Abyssal Directorate): the cohort's way down, 100 m —
four berths of hull taken below the Shelf line at PR-3 (SIG 14 idle, 26 cruise,
38 with a full hold; no weapon; 800 hull). A deep-pressure hull, domed like the
Precentor's: a head plate, four bay plates behind it and a stern plate, lapped,
each coming out narrow from under the plate ahead and flaring to a pale lip
that stands over the plate astern, its after corners drawn out to points, a
waist at each of the three joins between the bay plates, the two amidships
plates the widest and as deep under the rims as they are tall over them, and
the stern plate the smallest, with a single ducted drive standing out of its
after wall. A short rostrum on the keel with an antenna reaching ahead of the
head either side of it and open water between: the port antenna the hydrophone
comb, the heavier, a rank of spines down its outboard edge as the Precentor's
boom carries them, and the starboard a bare feeler. A listening dome forward,
bedded in the forward bay plate's open back clear of both joins. Four cohort
bays set into its belly behind pressure hatches low on the flanks, one to a bay
plate, alternating sides, each standing off its flank on a collar square to the
hull, a lug, so its rim shows past the corners of the plate ahead. A rank of
four walking limbs down each flank, paired across the keel, one pair to a bay
plate, rooted ahead of the bay and under its level and held out square to the
hull, clear of the shell and of the hatch. Ballast tanks bedded in the belly
either side of a heavy keel with a raked stem. Lit low and cold at the hatch
rims and at a boss on the dome's crown; the doors behind the rims stay dark
until the bays are occupied, when they glow through their hatches.
```

The block was amended in #2270 to the lapped plate the owner picked on #2248
([the target](screenshots/issue-2248/README.md)). The dome lies on the forward bay plate, where
it lay across the join behind the head. "Ribbed" went with the orbs' ribs: a lapped plate's lip
is its own edge. The hatches stand on collars 3 m proud, square to the hull, where the orbs'
stood 1.8 m: a lapped plate is widest at its lip, so a hatch ahead of the lip sits inboard of
the corners of the plate ahead, and a short collar hid its rim behind them. The limbs root
under the hatches' level, so no limb crosses a rim from the bow quarter. The tanks are bedded
in the belly.

The Verger was written without a faction lock — the Biomass was the lock, as the Chorister's
is — so a navy rendering for one fielded the plan the block then gave, the ribbed pressure
hull, the four bays behind their hatches low on the flanks, the dome forward, the tanks about
the keel and the one ducted drive, composed with its own FACTION block, with the light kept
low and cold. Since #1582 the hull is the Directorate's alone, and those variants are dormant
([models-plan.md](models-plan.md) §3.4). #2027 redrew the block and the Directorate's model
to [factions.md](factions.md)'s silhouette law — the antennae, the waists between the bay
plates and the limb rank are that navy's rule. #2029 redrew the Consortium's to its own: one
black pressure hull 19 m across with a sail, the head plate and the four bay plates as five
sheaths of plate round it, the ribs as four ring frames, the dome on the head plate with its
lit boss, and a stern cone drawn down to the one duct. The four bays are four locks, a pair
forward of amidships and a pair abaft it, each 18 m long, low on the flank and 4.15 m clear of
the frame that passes it, with one hatch on its top: a collar, a dark door and a lit rim. The
locks mirror and the hatches on them alternate sides by station, since one lock a side
amidships is the Corvette's sponson station and four locks on alternate sides bend the outline.
The ballast tanks lie under the hull either side of a ribbed keel. It builds no antennae, comb
or limbs (`tools/hull-models/hulls/verger-bathyarch.mjs`). The Knights' Verger keeps the plan
it was given. Since #2274 it wears [the Knights' cut](#the-knights-cut--spec-2272) as
a hold: a ridge down its back over a flank wall the four hatches stand on and a flat belly for
the tanks and the keel, three long cut stones along the crown, their settings meeting under
two of its three frames, guard wings ground to an edge and a broad raked fin
(`tools/hull-models/hulls/verger-hadron.mjs`).

```text
UNIT — Antiphon (pair with Hadron Knights): the Order's way of arriving, 110 m
— three berths of hull, and what it lands, lands with +1 PR for twenty seconds
(SIG 12 idle, 35 cruise ahead, 3.5 astern; 44 ahead with a full hold; no
weapon; 700 hull). A blade hull in the Clarion's family with a low ridge down
its back and flanks ground to a knife chine, and a wide three-bay landing deck
across the back, the three bays let into it, a crystal resonator ring lying
flat around the deck that is the grant made visible. Three cut crystal stones
run from the deck's nose toward the bow, each shorter than the last, set in a
channel of shadow indigo that runs on to the bow mark; a bare channel runs from
the deck's tail to the drive in the spine. Swept guard wings framing the deck,
ground from a ridge to the leading edge, one long crystal stone along each tip;
a broad raked fin and a raked keel blade. Lit from the bow back like every
Order hull — a navigation mark at the bow and on each shoulder of the deck —
and dark astern; the resonator ring flares when the deck opens.
```

### The scouts — one a navy, and two ways of not being heard

The four scouts of [units.md](units.md) "The scouts" (wave 2 of
[roster-plan.md](roster-plan.md), #506). None carries a gun — the Light Scout is the scout
that also shoots — so what a scout's silhouette has to say at RTS distance is its *sensor
argument*, how this navy finds things: the Beacon pings, the Acolyte plants its ears, the
Herald points its horn and runs. Two of the four are a *state* made into geometry, and the
model is generated in that state: the Glider with its drive cut and its wings spread, the
Herald with the cone's mouth open. The lighting clause is the idle/cruise pair as ever; the
Beacon's ping is the one transient, and the Herald's cruise figure is a cone figure, lit
ahead and dark astern like every Order hull.

```text
UNIT — Beacon (pair with Consortium): the picket that shouts, 70 m — a cheap
active sonar fired every 20 s at SIG 80, and nothing else (SIG 30 idle, 42
cruise; no weapon; HYD 55). One riveted pressure cylinder, stout for its
length, a fifth as broad as it is long, closed by a dished head at each
end, with four stern fins, the planes' tips a little outboard of the
flank, and one shrouded screw abaft the after head. Athwartships
amidships, the transducer drum, carried high in a bolted saddle let into
the crown, a cheek fore and aft of it: a banded cylinder bigger round than
the hull that carries it, its two dished heads standing at least 4 m clear
of the pressure hull, one off each flank, with hoop flanges, a dogged
inspection hatch and a stub lamp mast over it — so the plan is a short bar
crossed amidships by a shorter, thicker one, and the cross is the sonar. A
short sail ahead of the drum, lower than its crown, with a dogged crew
hatch in its top, a ballast tank under each bilge inside the hull's plan,
plate patchworked older-under-newer. No hull frame stands abreast the
drum, and nothing stands ahead of the bow head. Dim amber running lights
along the crown's shoulders and a lit hoop round each end of the drum,
outboard of the flank, at rest, the hoops brightening to a sustained glow
under way; the drum floods bright for the instant of a ping, once every
twenty seconds, and is dim again between — the cadence is the light.
```

```text
UNIT — Glider (pair with Pelagia): the quiet way out, 55 m — a hull that cuts
its drive and coasts, still under way at 35 of its 105 m/s (SIG 8 idle, 16
cruise, 1.8 gliding; no weapon; HYD 45). A winged seed, a double samara: a
slim grown seed body on the centreline and two broad wings swept aft from
one station, one off each flank on a narrow stalk, the starboard wing the
longer, its tip drawn out aft past the port's; each with growth rings
across its blade and a stiffening vein along its leading edge; and the
muscle-drive tail folded flat along the stem — the model is the hull with
its drive cut, which is the state it was grown for. Nearly black:
navigation marks only, the wing veins barely showing, and the tail's veins
unlit, because they light only while the drive turns.
```

```text
UNIT — Acolyte (pair with Directorate): the ears that sit still, 58 m — the
Listening made a hull that holds a chokepoint rather than driving past it
(SIG 10 idle, 20 cruise; no weapon; HYD 60 under way, 85 stationary; PR 2,
3 under the Directorate's baseline; 40 m/s; 90 nodules and 15 Biomass). A
squat carapace, wider in its limbs than in its shell: three lapped plates
behind a nose plate, the middle one the widest, each coming out narrow
from under the plate ahead and flaring to a pale lip that stands over the
plate astern, its after corners drawn out to points, with a waist at each
of the two joins between them and a third where the head plate comes out
from under the nose plate; the last plate the smallest, so the stern ends
in its two points and the telson between them. Eight hydrophone limbs walked out and planted, paired across the
keel, slender in the bone and stout at the knee, each ending in a
hydrophone spike planted point-down. The fore pair is rooted in the nose
plate and planted ahead of the head, one either side of a short rostrum
on the keel, with open water between them: the fork. The port fore
hydrophone is the great ear, the larger of the pair. A rank of three limbs
follows down each flank, the first raked ahead, the second square to the
hull and the third raked astern, each standing clear of the shell. A
telson, and a listening dome sunk low into the middle plate's open back,
clear of both joins. The limbs
are the array and the model shows them down and planted, which is the
posture it hears at 85 in; under way they fold flat under the shell.
Nearly black: a photophore on every other limb's knee, alternating sides
down the hull, so that no lit knee answers another across the keel.
```

The block was amended in #2270 to the lapped plate the owner picked on #2248
([the target](screenshots/issue-2248/README.md)). The nose collar is a nose plate, a fourth
plate with the hull's rounded nose, since a lapped shell has no seam to stand as a collar;
the third waist is where the head comes out from under it.

The Acolyte was written without a faction lock — the Biomass was the lock, as the
Chorister's is — so a navy rendering for one fielded the plan the block then gave, the squat
shell, six limbs planted in a hexapod's tripod stance and the sunk dome, composed with its
own FACTION block, with the light kept nearly black. Since #1582 the hull is the
Directorate's alone, and those variants are dormant ([models-plan.md](models-plan.md)
§3.4). The Commune's was redrawn all the same in #2028, since the silhouette law's measure
reads every map ([factions.md](factions.md), "Silhouette law"): one smooth seed drawn down
astern to a root, the tergites as growth rings round it, the dome sunk in the middle one,
and the block's then six limbs as one pair of round listening pads on petioles, a
photophore on each petiole's knee. The block and the Directorate's model were redrawn to
that law in #2066 — the hips paired across the keel, the fore pair planted ahead of the
head as the fork, the great ear, the waists and the light on every other knee are that
navy's rule. #2029 redrew the Consortium's to its own: one black pressure hull 15 m across on
a 58 m length, which is the squat, with a sail, the three tergites as three sheaths of plate
round it and the dome sunk in the middle one, its rim 0.45 m under the crown plate and its cap
0.9 m over it. The array is four jack pads, one on each flank
fore and aft, each 13.5 m long and 4.15 m clear of the sheaths it lies beside, with six
hydrophone jacks planted through them: a house on the pad's top, a ram down through it and a
hydrophone drum face down 2.2 m under the hull's belly. A side's three jacks stand two on one
pad and one on the other, opposite ways port and starboard, since three in a rank each 4 m
clear is the Directorate's limb rule. It keeps the six jacks and six lamps its file carried
from the block as it read before #2066, one lamp on each jack's house, and builds no fork, no
great ear and no waists (`tools/hull-models/hulls/acolyte-bathyarch.mjs`). #2031 redrew the
Knights' to its own, on the owner's reading of 10 December 2026: one pale-alloy blade 9 m in
beam on the 58 m length and 2.8 m deep, which is the squat, its point the rostrum and its
drive prism the telson. The three tergites are the fore blade, a hexagonal housing amidships
and the after blade, the housing the widest at 12.1 m, with the dome sunk in a well on it,
its pole 0.5 m over the well's coaming. The array is two straight hydrophone bars across the
keel, each 4 m across and drawn to a point at both ends: the fore one 24 m from point to
point, 13 m ahead of amidships, and 1.0 m deep, and the after one 34 m, 9.5 m abaft, and 1.2 m
deep. The fore bar was 3.2 m across until the owner's answer of the same day made it 4 m: at
the chart's floor the narrower bar was one column thick at two of the eight grid offsets, and
it is the part that tells this hull from a Light Scout. Four
hydrophone spikes are planted point-down, one under each bar 4 m in from each of its points,
2.8 m under the housing's belly, with a photophore on the bar's ridge over each: four lamps
in two mirrored pairs. Two bars at two stations with the housing between them, alloy to their
points and the crystal planted under them, tell it from the Light Scout's one bar with a
crystal on each end. It builds no limb rank, no fork, no great ear and no waist between its
plates: the water between each bar and the housing is the only narrowing in its plan
(`tools/hull-models/hulls/acolyte-hadron.mjs`).

```text
UNIT — Herald (pair with Hadron Knights): the scout that scouts by leaving,
65 m — the cone with its mouth open (SIG 14 idle; 45 cruise ahead, 15.8 on
the beam, 4.5 astern; no weapon; HYD 55; 100 m/s). A short blade hull,
bilaterally symmetric, forked at the bow into two crystal-edged tines with
an emitter crystal standing in the throat between them — the fork is the
horn and the slot is the cone's mouth. Each tine is ground from a ridge to
its three edges, and the outer edge is the crystal's. The hull has a ridge
down its back, two facets a side from a knife chine, whose joins sweep
forward as they run out, as the tines do, and two long pointed crystal
stones set along the ridge in shadow indigo, a pair as the tines are. It is
widest just abaft the fork and drawn aft to a flat transom in the hull's own
section with the drive prism in the spine; a raked fin above and a keel
blade below: no guard wings, no canards, nothing astern to hear. Nearly
black at rest but for the crystal in the throat and the one mark astern;
under way, sustained glow along the tines' inner edges, thrown forward out
of the fork, and dark astern but for that mark — the quarter it is loud in
is the quarter it faces, and the quarter it shows you is the one it runs in.
```

### The ordnance hulls — one a navy, and one corner of the triangle each

The four ordnance hulls of [units.md](units.md) "The ordnance hulls" (wave 3 of
[roster-plan.md](roster-plan.md), #507), one on each corner of
[systems-combat.md](systems-combat.md) §2's triangle. What an ordnance hull's silhouette has
to say at RTS distance is *what it carries and how much of it*: four tubes are countable, a
magazine of one reads as a single committed weapon, a decoy rack is not a gun, and a charge
rack is not a tube. Two of the four are a cycle made into geometry — the Broadside is a box
that four tubes are bolted to, so a spent one is four open doors on a bare hull, and the
Lance is a rail for one weapon with the weapon's nose for a bow, so a spent one is a hilt
with no blade. The lighting clause is the idle/cruise pair as ever: the Broadside's launches
are its one transient, the Thurible's 85 belongs to the charge and not the hull, the Weaver's
light is what it leaves behind rather than what it carries, and the Lance's cruise figure is
a cone figure, lit ahead and dark astern like every Order hull.

```text
UNIT — Broadside (pair with Consortium): the alpha strike, 120 m — four tubes
and a magazine of four, and no gun at all: twelve seconds of ordnance, then
ninety of sailing home empty (SIG 42 idle, 58 cruise, +25 at each of the four
launches; no gun; 700 hull; 40 m/s). One long riveted box pressure hull, a
quarter as broad as it is long, its chines chamfered, the forward tenth
drawn in to a blunt bow face over a third of the beam wide with a bow plate
and a hazard band standing proud across it, the stern drawn in a fifth of
the beam. Outside it, the four tubes as four casings, two a side in tandem
along each flank: each a banded pressure cylinder over a quarter of the
hull's length, toed a few degrees outboard so the after tube fires clear of
the forward casing's tail, carried on two saddles off the flank with a band
strapping it down over each and its outboard face at least 4 m clear of the
pressure hull, a hinged muzzle door on its forward face, a dogged breech
door at its tail with a lit hoop round the casing ahead of it — so the plan
is a slab with two raked teeth a side, and the teeth are the count. Between
each casing and the flank a wedge of open water widens from the breech to
the muzzle, and nothing lies in it but the two saddles: no blister, no
pipe, and the ballast tanks lie under the turn of the hull inside its plan.
On the crown a short sail aft with a plane a side, a dogged crew hatch
forward, and between them plate patchworked older-under-newer and nothing
else — no turret, no crane, no mount: the hull is a box four tubes are
bolted to, and once the four doors have opened there is nothing on it that
points at anything. No ram and no teeth: the plough is the Bulwark's. Two
shrouded screws abreast under the stern abaft a skeg, a rudder abaft each,
inside the hull's length, so nothing stands ahead of the bow plate or off
the stern. Sustained amber glow at rest and under way alike — the hoop at
each breech door, the light the chart reads, with the sail's ports boxed
out of its walls and two raised vent gratings on the stern's lip, and one
mark at the bow; each muzzle door floods for the instant of a launch, four
times in twelve seconds, and is dark again after.
```

```text
UNIT — Weaver (pair with Pelagia): the lie, 70 m — three noisemakers in a
magazine, laid on the move ahead of an approach, and no weapon on the hull
itself (SIG 12 idle, 22 cruise; each laid decoy 45 for 25 s, astern of it; no
weapon; 320 hull; 75 m/s). A grown stem with three decoy pods strung along it
like seeds on a stalk: a fine nose, a slim seed body with growth rings, then
three bulbs in a row down the aft two thirds, each a smooth bladder the same
size as the one before it, so the plan is a beaded thread and the beads are
the count; the aftmost sits at an open lay port in the tail, a muscle-drive
fluke behind it, a pair of leaf trim vanes forward. The pods are not the
Spinner's sacs and not tubes: each is a whole bladder that leaves the hull,
and the stem is what stays. Nearly black at rest, navigation marks only;
under way a dim vein along the stem, and the pods dark, because a decoy is
dark until it is laid and loud after — the light this hull makes is behind
it in the water, never on it.
```

```text
UNIT — Thurible (pair with Directorate): the censer, 105 m — a PR-3 hull that
bombs upward, depth charges fused above itself into water the Listening does
not own, and a modest gun so it is not helpless between racks (SIG 16 idle,
28 cruise; 85 at every detonation, and that is the charge's, a band above; a
45-damage gun at 500 m; 620 hull; 42 m/s; 300 nodules and 40 Biomass). A
horseshoe crab, segmented: a rostrum on the keel with a claw reaching ahead
of the head either side of it and open water between, the port claw the
crusher and the larger; then a crescent head shield, the widest plate, a
dome standing out of a flat, smooth brim whose two corners are swept back
to points past the first join, two unequal eyes on its shoulders; and five
lapped shell plates behind it, each coming out narrow from under the plate
ahead and flaring to a pale lip that stands over the plate astern, its
after corners drawn out to points, a waist and a shadow at every join,
drawn down to a telson spike, so the plan is a crescent tapering to a tail
by barbed scallops; the charge rack let into the back as open-topped cells
in two ranks, each a round well with a hinged lid, the lids standing open
upward because up is the way this hull fires — a rack, not a tube, and no
cell faces forward; one small spine-gun off the centreline ahead of the
rack, laid forward, a spine on the crest of each lip raked aft, leaning to
starboard and to port by turns, a rank of walking limbs down each flank,
paired across the keel and folded forward, standing clear of the shell, a
ribbed pressure keel under all of it. Dim: rows of photophores on the
plates' flanks, the dome and the shield's brim in a pattern that repeats on
neither side, the cells dark; nothing on the hull flares when it fires,
because the light and the 85 are the charge's, above it.
```

The block was amended in #2268 to the shell the owner picked on #2248
([the target](screenshots/issue-2248/README.md)): the lapped plate is the navy's, and the
other thirteen hulls take it next; the crescent shield is this hull's alone. The marginal
spines the block asked for went with it: the plates' drawn corners do their work.

The Thurible was written without a faction lock — the Biomass was the lock, as the
Chorister's is — so a navy rendering for one fielded the plan the block then gave, a shield
over a tail, with the open-lidded rack on its back and the one spine-gun, composed with its
own FACTION block, with the light kept dim. Since #1582 the hull is the Directorate's alone,
and those variants are dormant ([models-plan.md](models-plan.md) §3.4). #2027 redrew the
block and the Directorate's model to [factions.md](factions.md)'s silhouette law — the
segments, the claws and the limb rank are that navy's rule — and #2028 redrew the Commune's
to its own, since the law's measure reads every map ([factions.md](factions.md), "Silhouette
law"): one smooth seed drawn down astern to its own tail point, the shell plates as five growth
rings round it, one for each join behind the head shield, and the rack carried in two smooth
seed pods, one a side on a petiole and trailing aft, each with one fullest station and a fall
each way from it — four cells in the starboard pod and three in the port, each a cup let into
the pod's back with its lid fallen right back to lie on the pod abaft it, where the block stands
the lids open upward, so that no lid or cup stands out of the pod's outline from the conn view at
its home pitch of 55° —
in place of the block's claws and limb rank, with the one spine-gun kept and six thorns down the
back, one on the head shield and one on each plate behind it. The block's spines off the rims of
the last two plates are dropped: small parts standing off the outline in a rank along a flank
are what the Commune's third rule refuses. Its photophores are a row down each flank of the
shield, five to port and four to starboard, every one inside the outline from above and from the
conn view at its home pitch; under 55° cups and lids, and lower still the lamps, stand outside it
(`tools/hull-models/hulls/thurible-pelagia.mjs` lists every departure and what stands outside at
which pitch). #2029 redrew the Consortium's to its own: one black pressure hull 16 m across with
a sail, the head shield as a charge bank on each bow shoulder, its leading corner chamfered back
to the hull's flank, 4.15 m clear of the frame that passes its trailing edge, the widest ring it
lies beside. The rack is seven cells on the two banks, four to starboard and three to port, each
a six-plate collar with a dark well and a lid standing 77° open. The five shell plates are five
ring frames down the after body, and the taper is three square steps, bank, saddle tank and bare
drum, drawn down to a 9 m stern cone whose screw hub runs out to a point for the telson spike.
It keeps the one spine-gun, to port, and the ribbed pressure keel, and builds no claws, eyes,
spines or limbs (`tools/hull-models/hulls/thurible-bathyarch.mjs`). #2031 redrew the Knights'
to its own, on the owner's reading of 10 December 2026, "Straight shield, wait on #2067": the
shield and the tail in straight edges, with the block's plan kept, a shield tapering to a tail.
The head shield is one pale-alloy blade laid flat, a kite 42 m in beam and 12 m deep at its
shoulder with a ridge on its crown and a knife edge at its rim, drawn forward through a nose to
a rostrum whose point is the bow. Its trailing edge rakes in over 2 m to one straight-edged tail
blade, 9 m in beam where it leaves the shield and 5 m at its end, which stands for the five
shell plates and carries no step and no waist; a crystal telson 7 m long ends it, and its point
is the stern. The rack is eight cells in two mirrored ranks of four, 7.5 m off the keel on a
10 m pitch: each a six-sided crystal collar 5.6 m across round a dark-steel floor, with a
shadow-indigo lid standing 77° open on its after edge. The one spine-gun lies forward on the
centreline ahead of the rack, shadow indigo on the alloy, under a level barrel 10 m long. It
keeps the ribbed keel, stands one upright fin on the tail for the spines, and lights twelve
photophores in six mirrored pairs, four pairs on the shield's flanks and two on the tail's. It
builds no claws, eyes, limbs, rim spines, segments or waists. The rack is its instrument,
read as the law's ring eight times over. Every ring lies inside the shield's outline, so the
flat plan is the blade alone: the owner kept that reading on 10 December 2026, and the law's
Knights rule names the hull for it ([factions.md](factions.md), "The Knights"). That plan
read nearest the Commune's Runner, a 14 m craft then outside its own navy's bands, and the
owner picked it knowing so. #2067 redrew the Runner, and the Knights' Thurible's nearest plan
is the Offertory's (`tools/hull-models/hulls/thurible-hadron.mjs`).

```text
UNIT — Lance (pair with Hadron Knights): the committed shot, 95 m — one
torpedo, a magazine of one, and a tube that refuses any bearing outside the
hull's own cone, so it can only fire at what it faces, and a hull facing you
is at its loudest (SIG 20 idle; 50 cruise ahead, 17.5 on the beam, 5 astern;
no gun; 380 hull; 65 m/s; 320 nodules and 40 Resonance Crystal). A lance in
plan, bilaterally symmetric: a spike, a crossguard and a grip. The spike is
an open faceted rail the length of the forward third with the one torpedo
lying in it, its nose standing in a crystal muzzle collar as the bow — the
weapon is the point of the ship, and with it fired the hull is a hilt with
no blade. The crossguard is two crystal-edged guard blades amidships opened
to a right angle, their leading edges at 45° to the keel: the cone's own 90°
drawn as the guard, and the tube launches only between them. Each blade is
ground from a ridge to that edge, and the edge itself is the crystal's. The
grip is a narrow shaft aft with a ridge down its back, two facets a side
from a knife chine, and four long pointed crystal stones set along the ridge
in shadow indigo, to a flat transom with the drive prism in the spine; a
thorn of a fin above and a swept keel blade below — no canards, no guard
wings astern, nothing behind the guard to hear, and nothing of the Reciter's
needle. Dim at rest but for the crystal in the collar and the one mark
astern; under way, sustained glow along the guard's leading edges and up the
rail to the collar, thrown forward, faint on the beam and dark astern but
for that mark — the quarter it is loud in is the quarter it can fire into.
```

### The siege hulls — one a navy, and four answers to a wall

The four siege hulls of [units.md](units.md) "The siege hulls" (wave 4 of
[roster-plan.md](roster-plan.md), #508), each its navy's way of taking a wall down, and only
one of them a gun ([systems-combat.md](systems-combat.md) §9, "A weapon that is not a
weapon"). What a siege hull's silhouette has to say at RTS distance is *what it does to a
wall*: cutters that reach, a seeding arm that does not, a resonator that is an instrument
rather than a weapon, and a barrel with the whole hull braced behind it. Three of the four are
a working state made into geometry, and the model is generated in it, as the Glider was with
its drive cut: the Furnace with its cutter ladders run out, the Lure with its fan spread, the
Tocsin braced and firing. The lighting clause is therefore three bands rather than the
idle/cruise pair — at rest, under way, and working — because the working figure is a band
jump for those three (the Furnace's 55 to 75, the Lure's 24 to 55, the Tocsin's 55 to 88),
and the Tocsin's are cone figures, lit ahead and dark astern like every Order hull. The
Blight is the fourth and the exception on purpose: it has no working figure, nothing on it
brightens when it seeds, and the wall it seeds goes on sounding exactly as it did — the
silence is the design claim, not an omission.

```text
UNIT — Furnace (pair with Consortium): the cutters, 115 m — thermal cutters,
the same tool that opens kelp, turned on plate at 320 m, on a hull that must
stand still at a wall for half a minute while a Bulwark keeps the line off it
(SIG 40 idle, 55 cruise, 75 cutting; cutters that do 100 to a structure and
9 to a hull every two seconds at 320 m, so a Corvette out-trades it four to
one; 900 hull; 32 m/s; 380 nodules). One riveted box pressure hull, a fifth
as broad as it is long, its chines chamfered, the stern drawn in a quarter of
the beam, the bow cut square four fifths of the way along the length to carry
the cutter gantry. Outside it, the gas plant, because gas under pressure is
not kept in a hull with people: a gas bank bolted to each bow quarter, a
riveted rack a fifth of the whole length standing the height of the flank,
from the lower turn of the hull to the upper, at least 4 m clear of the
pressure hull, square at both ends, on knees off the hull's lower shoulder,
twelve banded gas flasks lying athwartships in it in two tiers of six with
their dished heads at its outboard face, lamp housings along its top rail
and a hazard band standing proud across its forward face — so the plan is a
hammer with three prongs out of its face: the prongs are the count and the
head is the plant. Across the crown between the banks the manifold header, a
feed pipe in from each bank and a valve wheel to each ladder; ahead of it on
the bow the cutter gantry, a boxed frame no wider than the hull; and run out
through it ahead of the bow face, a fifth of the whole length, the three
cutter ladders, one on the keel and one either side, all three inside the
hull's own beam: each a lattice boom with a hooded burner head at its end
and gas lines strapped along it back to the manifold. Abaft the banks a low
pump casing on the crown with pipe runs forward to the header, a sail aft
with a plane a side, ballast tanks under the turn of the hull inside its
plan, and two shrouded screws abreast under the stern abaft a skeg, a rudder
abaft each, inside the hull's length; plate patchworked older-under-newer.
Abaft the banks the flanks carry plate and nothing else — no casing, no
tube, no turret — and nothing stands off the stern; a burner head is a
nozzle under a hood, not a muzzle. The model is the hull with its ladders
run out, the state it is built for; under way they stow raised against the
gantry. Sustained amber glow at rest and under way alike — the lamp housings
along both banks' top rails, the light the chart reads, with the sail's
ports boxed out of its walls and two raised vent gratings on the stern's
lip, and one mark at the bow; cutting, burning bright — the three burner
heads the brightest thing on the hull, the bow floodlit from the gantry, the
ladders and the manifold lit along their length, visible machinery light: a
siege you can hear being prepared.
```

```text
UNIT — Blight (pair with Pelagia): the spore, 80 m — a hull that seeds a
Deepbloom strain on a structure at 350 m and leaves, and the strain eats 1%
of the wall's maximum hull a second for 60 s, 60% of it and never the last,
while the wall's own SIG never moves (SIG 10 idle, 20 cruise, and no working
figure; no weapon; 340 hull; 60 m/s; 300 nodules and 60 Resonance Crystal).
A split seed: a slim grown pod with growth rings, widest a little forward of
amidships and never wider at the bow than at the waist, its husk parted at
the bow into two rounded lobes that curl outward, and standing in the cleft
between them the seeding arm — a short jointed stem folded back on itself
with the spore head at its tip, a pale sac under a membrane, reaching no
further than the husk's own lips; one spore sac sunk into the back
amidships, showing through the shell as a paler dome; leaf trim vanes
forward; a muscle-drive fluke astern. The arm does not reach and is not a
boom: this hull seeds by coming close and touching, and the plan is a pod
with a cleft nose, curved everywhere, not a fork. The model is the hull with
its husk open and the arm presented, which is the state it seeds in; under
way the lobes close over it and it is a seed again. Nearly black at rest,
navigation marks only, the sac's dome unlit; under way a dim vein along the
stem. Nothing on it brightens when it seeds — no flare at the arm, no light
in the sac, no change on the wall — because the silence is the weapon: every
other way of taking a wall down announces itself, and this one is a Refinery
whose hull is falling with nothing to hear.
```

```text
UNIT — Lure (pair with Directorate): the song, 100 m — a PR-3 hull that
sings for 60 s and doubles what fauna hear from anything within 500 m of the
point it sang at: the Listening does not knock the wall down, it tells the
Drift where the wall is (SIG 14 idle, 24 cruise, 55 singing; no weapon; HYD
60; 560 hull; 40 m/s; 280 nodules and 50 Biomass). A segmented deep body,
domed and jointed: a slender rostrum on the keel with an antenna reaching
ahead of the head either side of it and open water between, the port
antenna the longer; two unequal eyes on the head's shoulders; three
lapped tergites and a jointed abdomen of four lapped plates drawn down
toward the stern, the head's prow closed and rounded and every other plate
coming out narrow from under the plate ahead and flaring like a bell to a
pale lip that stands over the plate astern, its after corners drawn out to
points, a waist and a shadow at every join; a rank of folded walking limbs
down each flank, paired across the keel, each rooted under its plate's
flare and standing clear of the corners, and marginal spines off the
abdomen's rims astern of them at different stations each side; a ribbed
pressure keel — with the abdomen's last plate spread into a sounding fan:
five chitin plates opened wide astern, two a side about a telson, a file
ridge down the back of the abdomen's first plate, between its neck and its
lip, with a plectrum limb raised over it from the port flank of the plate
astern, its knee standing outboard of the shell, the one limb with no
partner across the keel, and a resonating bladder in the abdomen forward of
the fan, showing through the plate as a dome, a step darker than the plate
at rest and paler than it only lit; a spine on the crest of each plate the
file does not stand on, leaning to port and to starboard by turns.
The fan is an instrument and not a weapon — nothing on it points and nothing
on it fires — and the plan is antennae forward and a fan astern, widest at
the stern, where the sound leaves it. The model is the hull with its fan
spread and the plectrum raised, which is the state it sings in; under way
the plates fold into a telson and the limb lies flat. Nearly black at rest,
photophores in a pattern that repeats on neither side; under way a dim row
along each tergite's edge; singing, sustained glow — the bladder's dome lit
through the shell and each plate of the fan lit along its rib — because the
song is the loudest thing this hull does, and it is still a band short of a
cutter.
```

The block was amended in #2271 to the lapped plate the owner picked on #2248
([the target](screenshots/issue-2248/README.md)). A plate here comes out at 0.56 of its lip's
beam where the navy's comes out at 0.66, since the fan is the widest thing on the hull and a join
counts as a waist from a tenth of that. The file stands on one plate where it crossed a join: a
lapped join is a step 2 m tall, and a fin laid over it stood twice as tall astern of the lip as
ahead of it.

The Lure was written without a faction lock — the Biomass was the lock, as the Chorister's
is — so a navy rendering for one fielded the plan the block then gave, a rostrum forward and
a fan astern, with the segmented body and the raised plectrum, composed with its own FACTION
block, with the light kept nearly black at rest and a band short of a cutter when it sings.
Since #1582 the hull is the Directorate's alone, and those variants are dormant
([models-plan.md](models-plan.md) §3.4). #2027 redrew the block and the Directorate's model
to [factions.md](factions.md)'s silhouette law — the antennae, the waist at every join and
the limb rank are that navy's rule — and #2028 redrew the Commune's to its own, since the
law's measure reads every map ([factions.md](factions.md), "Silhouette law"): one smooth pod
whose bow is its own rostrum and whose tail ends among the fan's blades, the tergites as
growth rings round it, the eyes on the head's crown, the bladder's dome in its back, and the
fan as four leaf blades on stalks, two a side, rooted on the abdomen's second and third
plates and not spread from its last, trailing aft so the plan is widest at 87 % of its length
— the block's "widest at the stern" read as widest within the last 15 % — with the starboard
outer blade's tip drawn out to the stern. It has no antennae and no marginal spines, and it builds
no third pair of fins for the block's limb rank, which is that script's choice: the measure counts
a limb where a part stands 4 m clear of the body and reads two a side here, the four blades, so a
third pair standing 4 m clear would read three a side, the Directorate's "rank of at least three
limbs down each flank, each standing at least 4 m clear of the body" ([factions.md](factions.md)),
and a pair that does not stand clear draws no fin in plan. It has a spine on each of the three
tergites and none on the abdomen's two plates the file
does not cross; one unlit vein across the back for each tergite's edge row; the file ridge kept;
and the plectrum grown as one hooked thorn on the crown abaft the dome, rooted to port of the
keel line and bent over the file, with no joint and no knee outboard of the shell, since the law
has the Commune grow a plan's limbs as fins and the fan is this hull's
(`tools/hull-models/hulls/lure-pelagia.mjs` lists every departure from the block with its
figure). #2029 redrew the Consortium's to its own: one black pressure hull 18 m across with a
sail, the three tergites as three sheaths of oxide plate round its forward body and the
abdomen's four plates as four ring frames down its after body. The fan is five flat boards
racked side by side on one beam across the stern cone, the telson on the keel line and two a
side, 27 m across and 4.05 m clear of the widest ring on the hull, a frame; they lie parallel,
square to the beam, and step in length. The model it replaced splayed five vanes from one joint
and read a fill of 0.53 under the Consortium's floor of 0.65, with one notch 73 % deep
(`tools/hull-models/plans.mjs`); boards racked on a beam are that navy's straight runs and
square corners. The screw turns under the boards. It keeps the rostrum as a ram, the ribbed keel, the file as a toothed
rack on the after body's crown, the bladder as a black dome on a grey plate, and the plectrum
as one girder crane on the port flank, its knee 2.4 m outboard of the drum, the hull's one
part with no partner. It builds no antennae, eyes, limbs or spines
(`tools/hull-models/hulls/lure-bathyarch.mjs`). #2031 redrew the Knights' to its own, on the
owner's reading of 10 December 2026: one pale-alloy blade 13 m in beam on the 100 m length,
drawn to a point on the bow that is the rostrum, with no segment and no waist. The fan is kept
as it was given: five straight-edged alloy blades, two a side about a telson, 44.2 m across,
each with an unlit rib. They are rooted in a hexagonal hub 11.4 m in beam, which stands for the
abdomen's last plate and carries the bladder as a cut crystal stone in a well, 5.9 m ahead of
where the telson comes out of it. The file is one crystal crest of twelve teeth on the after
blade's ridge, 18 m long. The plectrum is a mirrored pair, one swept blade a side amidships:
each 15.5 m in span, its tip a chord 8 m long 18 m off the keel under a crystal pick, raised 17°
about its root. The pair stands beside the file, its picks' tip edges 1.1 m higher than the
tallest tooth, and reaches it nowhere; turned level about the same roots it lies flat. The fan
is the wider by 4.1 m a side, so the plan is still widest at the stern. It keeps the ribbed
keel, stands one upright fin for the spines, and lights six photophores in three mirrored
pairs. It builds no antennae, eyes, limbs, marginal spines or edge rows. The fan is its
instrument beside the blade, read as the law's horn, a flare open astern: the law names no
fan, and the owner kept that reading, and the pair beside the file, on 10 December 2026
(`tools/hull-models/hulls/lure-hadron.mjs`).

```text
UNIT — Tocsin (pair with Hadron Knights): the bell, 105 m — an energy gun
with 1,400 m of reach that fires only while stationary, and stationary it is
the loudest thing in the water short of a ping: outranged by nothing, caught
by anything that reaches it (SIG 22 idle; 55 cruise ahead, 19.3 on the beam,
5.5 astern; 88 firing ahead, 30.8 on the beam, 8.8 astern; a 70-damage gun
that does 200 to a structure at 1,400 m; 340 hull; 55 m/s; 340 nodules and
40 Resonance Crystal). A bell in plan, bilaterally symmetric, laid on its
side with the crown forward and the mouth astern. The barrel stands out of
the crown: a faceted emitter rail on the centreline, a third of the length,
ending in a crystal muzzle collar. Behind it the whole hull is the bell,
drawn in straight runs that meet at points — a faceted skirt of pale alloy
that runs slender from the crown's shoulders, opens at a knee into the
sound-bow, and opens wider again down a rim band to a lip astern that is
the widest beam on any Order hull, each run steeper than the one before it.
The lip is cut back in a shallow V between its two corners, so the mouth
stands open from above; a violet crystal spine runs down the back from the
breech to the V's point, and at the lip's two corners brace blades swing
out and down when the hull stops, and lock; in the mouth of the bell, the
drive prism, dark, because a hull that is firing is a hull that is not
moving, and seen from above between the lip's corners. No guard wings, no
crossguard, no canards — nothing of the Lance's chevron or the Reciter's
needle: the barrel is thin and the hull is wide, and neither is anything
without the other. The model is the hull braced and firing, which is the
only state it fires in; under way the blades fold flat along the skirt and
the prism is lit. Dim at rest but for the crystal in the collar and the one
mark astern; under way, sustained glow up the rail and along the crown's
ridge seams, thrown forward, faint on the beam and dark astern but for that
mark; firing, burning bright — the rail lit from breech to muzzle, the
crystal spine lit down the skirt, heat-shimmer about the collar — with the
mouth of the bell still dark, because the quarter it is loud in is the
quarter it fires into.
```

### The line hulls, and the anchor — the Corvette twice, and a bed with a drive

The three hulls of [units.md](units.md) "The line hulls, and the anchor" (wave 5 of
[roster-plan.md](roster-plan.md), #509): the two navies that had been opening, massing and
dying in a hull nobody owns get their own line hull, and the Commune's heavy, which is not a
heavy. What a line hull's silhouette has to say at RTS distance is *whose Corvette this is*,
because the duel is the Corvette's duel — both carry its two hardpoints and its 50 — and
everything that differs is what the doctrine did to the hull around them: the Caisson is the
Consortium Corvette's pressure cylinder a size up with a box of plate bolted round its
forward third, the Reed the skirmisher's wedge drawn out to a stem. The Bower is the third
and a state made into geometry, as the Glider was with its
drive cut and the Lure with its fan spread: the model is the hull grown out, because the
anchor is the thing it is for. The lighting clauses are what the numbers give. The Caisson's
is one band at every posture, as the Bulwark's is, because 64 idle and 64 cruise is a plant
with no throttle; the Reed's is the idle/cruise pair as ever; the Bower's is three bands — at
rest, under way and grown out — and its grown-out figure is the Sower's 45, *heard* at 18
because the cloud it grows suppresses everything inside it, itself included. The model's
lamps are the 45, the 36–60 band, and the 18 is the haze over them: the cloud is fog and not
lamps, exactly as the Spore Veil's own prompt has it, so what dims a grown-out Bower is drawn
around it and never on it.

```text
UNIT — Caisson (pair with Consortium): the line hull that cannot hide and
has stopped trying, 90 m — a Corvette with a third more plate, a slower
drive, and a plant that runs at one volume whether or not it is moving,
four above the Klaxon's line at every posture (SIG 64 idle, 64 cruise, +25
firing; the Corvette's gun, 50 at 550 m; 560 hull; 70 m/s; PR 2; 170
nodules). One riveted pressure cylinder, the Corvette's hull a size up,
about a sixth as broad as it is long, closed aft by a stern cone with four
stern fins and one open six-bladed screw abaft it, no ring round the
blades; its ring frames stand bare along the after two thirds, unclad and
never replated. Bolted round the forward third, the caisson: one box of
heavier riveted plate, its chines chamfered, patchworked
older-under-newer, standing at least 4 m clear of the pressure hull on
each flank, the cylinder's back standing through its crown, a blunt plough
bow drawn in to a flat plate face over half its beam wide with a stem
plate down its middle, its after face a square shoulder under a bolted
flange — so the plan is a bolt, a square head a third of the length on a
round shank, and the head is the third more plate. The Corvette's two
torpedo tubes let into the plough face, one each side of the stem plate,
with hinged muzzle doors. On the cylinder's crown abaft the shoulder the
plant: a riveted machinery casing narrower than the hull, two stacks
abreast on it, and a raked hood of exhaust louvres down each side that
have no shutters, because there is nothing aboard to throttle; a short
sail abaft the casing with a plane a side; ballast tanks under the turn of
the hull inside its plan. Nothing aboard is there to quiet it: no baffle,
no acoustic shroud, no cowl on anything. Nothing stands ahead of the stem
plate or abaft the screw, and between the shoulder and the stern planes
the shank carries its frames and nothing else outboard. Burning bright at
rest and under way alike — the louvres the brightest thing on the hull,
the stacks lit at the throat, floods along the edges of the caisson's
crown and across its shoulder, the sail's ports, and one mark at the bow —
because the loud state is the only state; the muzzle doors flood for the
instant of a launch. No dim state is drawn: the one quiet this hull has is
Silent Running, and that is the trade stated once — the quiet or the 12%,
never both.
```

```text
UNIT — Reed (pair with Pelagia): the line hull that wins the fight it chose,
70 m — faster, thinner and quieter than the Corvette it replaces, with the
Corvette's gun 130 m shorter, and the fight it loses is any other (SIG 12
idle, 20 cruise at 100 m/s, +25 firing; 50 at 420 m; 340 hull; PR 1, a
reed grows in the shallows; 105 nodules). A reed: a slim grown stem, the
thinnest gun hull in the roster, with a fine nose, growth rings at two
nodes where the stem swells, and a narrow leaf blade off each node swept
aft — one to starboard at the forward node, one to port at the after node,
alternate as a reed's leaves are, so the plan is not mirrored across its
keel and is still balanced. The Corvette's two hardpoints grown into the
stem below the nose as a pair of hollow nodes with lips, one a side, the
seed torpedoes inside them; a flat forked muscle-drive fluke astern, the
drive of a 100 m/s hull. No wing, no bulbs, no sac, no bloom: a reed is
hollow, and this stem is tubes and drive and nothing else. Nearly black at
rest, navigation marks only; under way a dim vein along the stem from node
to node, the leaves unlit; the two lips flare for the instant of a launch
and the stem is dark again.
```

```text
UNIT — Bower (pair with Pelagia): the anchor a swarm forms around, 105 m —
a Spore Veil with a drive: slow, quiet, no gun, and stationary for 30 s it
grows out a cloud at half the Veil's radius, 175 m, that suppresses
everything inside it, itself included, and it is a nursery for Spinner
magazines within 300 m whether it is moving or not (SIG 10 idle, 16 cruise,
45 grown out and heard at 18; HYD 40, 5 grown out; no weapon; 620 hull;
40 m/s; PR 1; 360 nodules). The Veil Mother's bed with a drive: a broad low
grown body, an oval in plan and the broadest hull the Commune has grown
as one body, its edge made of overlapping lobes that alternate a side at a
time, no two alike in size or spacing and one of them grown out well past
the rest, a blunt grown nose, and a broad short muscle-drive fluke astern
on the short stock the bed is drawn down to. Paired gill organs let into
the back along each flank with vent slits, exhaling the haze; slender spore
stalks standing off the back in a swaying rank, as the Veil's do; and the
nursery under the lobes along each flank — brood pouches showing through
the shell as rows of paler nubs, where a Spinner's mine regrows. No gun,
no arm, no sac, no bloom-bed: this is the Veil's own bed and not the
Sower's leaf, and nothing on it points at anything. The model is the hull
grown out — lobes spread, stalks standing, gills open and the haze rising
— which is the state it anchors in; under way the lobes fold in over the
bed, the stalks lie flat along the back, the gills close, and it is a seed
again. Nearly black at rest, navigation marks only; under way a dim
breathing line around each gill; grown out, sustained glow — the breathing
lines lit around the gills, the stalk tips lit, the brood nubs faint along
the flanks — and all of it seen through its own haze, because the 45 is
heard as 18 and the cloud is what does that: fog over the light, never
less light, and the haze is drawn around the hull and not on it.
```

### The carriers — one a navy, and a deck built empty

The four carriers of [units.md](units.md) "The carriers" and their four craft, "The craft"
(wave 8 of [roster-plan.md](roster-plan.md), #838; built in #840). No carrier carries a gun,
so what its silhouette has to say at RTS distance is *where its flight comes from*: the deck,
which has to read from straight above at 1 px/m. Every deck is built empty, for a mechanical
reason rather than a doctrinal one. A craft aboard is the deck's count and not an entity
([systems-combat.md](systems-combat.md) §15), and a craft in the water is drawn as itself,
so a craft modelled aboard would be drawn twice whenever the flight is out. Each cradle is
cut to its craft instead, and the craft is drawn by the space it leaves. Three navies' modules
hold the craft's plan once, read by both scripts; the Commune's sheaths are sized to a Runner
with its leaves folded. A craft is a hull nobody crews: no bridge, no hatch, no port. The
Spark stands nothing 4 m clear of its cell abeam: [factions.md](factions.md) exempts it by name,
and its block says what it carries instead. The lighting clauses are the idle/cruise pair as
ever. The +35 of a launch is the one transient every carrier shares, and the Order's two are
cone figures, lit ahead and dark astern.

These eight were authored outside rule 3's model of record, by the owner's decision on #840.
They are a series break like any built hull, and answer to their blocks and the round trip.

```text
UNIT — Gantry (pair with Consortium): the loud deck, 140 m — a yard's
gantry crane with a drive under it, the Slipway's line carried to sea, and
no gun at all: its slip builds two Sparks and launches them out of its
stern, louder than anything else in the water and meant to be (SIG 52
idle, 66 cruise, +35 at every launch; no weapon; HYD 45; a flight of two
Sparks, rebuilt one every 45 s; 1,500 hull; 38 m/s; PR 2). One riveted box
pressure hull, the drive, its chines chamfered, the forward ninth drawn in
to a blunt bow face half the beam wide, the stern cut square. Bolted down
each flank over the after three fifths and run out to the stern, its after
face the stern's own, a shop gallery: the Slipway's hall afloat, one long
riveted box standing from the middle of the hull's flank to above the
crown and at least 4 m clear of the pressure hull, carried on a knee under
each pilaster, pilastered, ridged, its forward outboard corner chamfered, a
hazard stripe along its inner eave, one banded stack and a rank of louvres
on a plenum over its engine room aft — so the plan is a narrow chamfered
bow and a broad square back, and the back is the yard. Between the two
shops, on the crown and inside the hull's own beam, runs the slip, open at
the stern: a riveted bed with a line light down each edge of its floor,
the hull's shoulder showing between the bed and each shop. A sail stands
on the crown at its head with a plane a side, and a stores hatch and a
dogged crew hatch lie on the crown ahead of it. The two berths lie on the
slip in tandem, both bow-aft to the mouth: each a rim of hazard paint cut
to a Spark's plan, the craft's two ways and four corner chocks inside it,
a stop across its stern end, and nothing on it, because a Spark aboard is
counted and not drawn; the after berth's ways run on to a lit launch sill
and a gate across the mouth hinged at its foot. Over the slip, parked
between the berths and the tallest thing on the hull, the gantry: an
A-frame leg a side on a bogie riding a rail along each shop's outer eave,
a box girder across the whole beam over both ridges, the trolley under it
with its fall and a lifting beam as long as a Spark's corner posts are
apart, the operator's cab hung on the girder's after face at its starboard
end, inside the beam. Two shrouded screws abreast under the stern abaft a
heavy skeg, a rudder abaft each, all inside the hull's length, so nothing
stands abaft the shops' after faces; plate patchworked older-under-newer.
No turret, no tube, no mount, no hydrophone: nothing on this hull points at
anything, and the slip is what it fires. Sustained glow at rest — the line
lights down both edges of the slip, the girder's worklight, the launch sill
and the engine-room louvres, the light the chart reads — with the stack
throats, the sail's ports and the cab's ports for the eye that gets
closer, and one mark at the bow; burning bright under way on the same
lamps, because 66 is over the Klaxon's line; the gate drops and the slip
floods for the instant of a launch, and the slip is back to its glow
after.
```

```text
UNIT — Spark (pair with Consortium): the Gantry's craft, 20 m — a cell
with a screw and a gun, built on the Gantry's slip and launched out of its
stern, crewed by nobody, and over the Klaxon's line under way, so its gun
carries the +12% and it is what a torpedo aimed at its carrier hits (SIG
40 idle, 62 cruise; 22 at 350 m on a 2.0 s cycle; 120 hull; 70 m/s; PR 2,
and no depth drive — it holds the band it was launched into; 120 s in the
water before the cell runs out). The Consortium's two shapes and nothing
else: a banded pressure cell lying fore-and-aft, dished at both heads, in
a riveted lifting frame — a rail down each side, a skid under each rail
that sits the Gantry's ways, a post at each corner with a hazard cap and a
lifting eye on its head for the gantry's lifting beam — so the plan is a
rectangle round a cylinder, and the rectangle is the berth's; nothing on
it stands 4 m clear of the cell abeam, because the frame is as wide as the
cradle it sits and no wider; a square wedge of a nose bolted to the frame,
a bumper plate across its tip with the hazard band on it; one short thick
gun on an open ring on the cell's crown forward, no shield; a riveted
drive box aft with the exhaust louvres laid on its roof and an open
four-bladed screw behind it, no shroud and no cowl. No dive planes and no
ballast, because nothing on it changes depth; no bridge, no hatch, no
port, because nobody rides it. Sustained glow from the exhaust louvres,
the brightest thing on it, and one mark on the nose; burning bright under
way on the same lamps; the muzzle flares for the instant of a shot.
```

```text
UNIT — Rootstock (pair with Pelagia): the strike nobody hears, 115 m — a
stolon with a drive, putting out Runners the way a plant puts out daughter
shoots: four craft at SIG 4 and no gun on the hull at all (SIG 8 idle, 16
cruise, +35 at every launch — its one loud moment; no gun; HYD 45; 620 hull;
55 m/s; PR 1; 340 nodules; a flight of four Runners, rebuilt one every 30 s).
A long slim grown stem swelling at four nodes, a growth ring girdling each,
closing forward to a rounded growing tip with a fifth ring forming behind it,
and drawn out astern to a peduncle and a short flat muscle-drive fluke, its
port lobe the shorter. At each node, a side at a time — starboard, port,
starboard, port — a budding sheath springs from a knuckle on the flank and
reaches forward and out: a boat-shaped bract of membrane split open along
its top, a broad rounded lip round a deep dark hollow the length and girth
of a Runner, pointed at the end the craft's nose lay in, with one pale scar
at its root where the daughter was attached. Four sheaths, each its own size
and angle, none opposite another, and all four empty: the sheaths are the
count, and a craft aboard is not drawn. From straight above the hull is a
dark stem carrying four pale rims round four dark slots. No gun, no mast, no
dome: nothing on it points at anything. Nearly black at rest, navigation
marks only — one on the crown behind the tip, one on the fluke; under way a
dim vein along the stem from node to node; a sheath's lips flare for the
instant a Runner clears them, and the deck is dark again.
```

```text
UNIT — Runner (pair with Pelagia): the daughter shoot, 14 m — the craft a
Rootstock puts out, the smallest hull the renderer draws and the quietest
thing in the water: nobody builds it, nobody orders it and nobody crews it
(SIG 4 idle, 9 cruise, +10 firing; a gun, 14 at 300 m on a 2.0 s cycle; HYD
20; 70 hull; 95 m/s; PR 1 and no depth drive; 120 s in the water). A
seedling that swims: a small grown seed body, fullest a little forward and
closing to a point at the bow, one growth ring at the node its two seed
leaves spring from — a pair of small membrane leaves swept aft, opposite and
unequal, the starboard the larger — and a narrow deep muscle-drive fluke on
edge astern, the drive of a 95 m/s hull. Its gun is one hollow lipped node
grown under the chin to starboard with a pale seed in it. No cabin, no
hatch, no dome, no mast: nothing on it is for a crew. Aboard it lies in its
carrier's sheath with its leaves folded along its body — the sheath is its
length and girth — and the model is the craft in the water, leaves spread,
the one state in which it is drawn. Nearly black at rest and under way
alike: one navigation mark on the crown and nothing else lit; the node's lip
flares for the instant it fires and is dark again.
```

```text
UNIT — Succentor (pair with Directorate): the deep deck, 130 m — the
precentor's deputy, a carrier that sits in the Abyssal and launches its
flight into the band it is already in. It has no gun of its own; its gun is
five Trebles, somewhere else (SIG 20 idle, 30 cruise, +35 at every launch;
no gun; HYD 60; PR 4, the Dredge's water; 900 hull; 34 m/s; 300 nodules and
60 Biomass). The Dredge's deep carapace drawn out round a deck. Aft, two
small lapped tail plates, each with a pale lip and a spine, marginal spines
off their rims at different stations each side, a telson and two tail
spines. Amidships, five broad low deck plates, the flattest back the navy
grows, each lapping the next under a thin pale lip: the deck is flat, and a
join is a waist in the rim and a pale line across the back, at each of the
four, and never a ridge across it, and a plate widens at once from under
the plate ahead, so a berth has deck under it. The deck's after edge is the
aftmost plate's lip, over the tail. At the bow, a head plate with a closed,
rounded prow and a pale lip over the deck, carrying a studded listening
dome 8.5 m across, six studs round it, with a violet aft dome 4 m across
off the centreline, and a short rostrum on the keel. An antenna reaches
ahead of the head either side of the rostrum, wide-set, with open water
between: a stout scape off each shoulder and a bare whip from its elbow.
The starboard antenna forks at the elbow, a second, shorter and finer whip
spread inboard of the first and never laid beside it, so the hull reaches
with three whips, two to starboard and one to port, the starboard rank one
longer as the Precentor's is; every whip ends in a fine point, a feeler and
not a finger. On each deck plate sits one cradle, alternating sides from
the bow as a Dredge's spines alternate: three to starboard and two to port,
the starboard rank one longer. Each cradle is laid with its bow 30°
outboard, so from above the five are ribs swept forward off a spine, and
the count reads at 1 px/m. Each cradle is cut to the Treble that is not in
it: a dark floor in the craft's body plan with a margin all round, and a
steel coaming round it from the stern, open at the mouth. Past the mouth
the floor runs on as a tongue between two launch mandibles, with a sill
across the opening and two clasps standing open at the craft's waist. The
deck is built empty: a craft aboard is the deck's count, and a craft in the
water is drawn as its own. A rank of five walking limbs down each flank,
paired across the keel, one pair to a deck plate, each folded at the knee:
a thigh out from under the rim to a knee standing clear of the shell, and
the shank folded back down under the deck. A short spine stands off the rim
of each deck plate on the flank its cradle is not on, so each flank
alternates mouth and spine from the bow, starboard a mouth first and port a
spine first, with a knee between each two and a fifth astern of the last.
Dim: a row of photophores down each flank of the deck, never answering
across the keel, and a sill lit across every cradle's mouth. Each mouth
floods for the instant of a launch and is dim again after.
```

The block was amended in #2271 to the lapped plate the owner picked on #2248
([the target](screenshots/issue-2248/README.md)). The deck is the one place the navy's plate is
drawn flat: a deck plate comes out at 0.97 of the height of the plate ahead (`lappedShell`
`fit`), where every other plate comes out at 0.85 or less and each join is a step and a shadow.
A berth lies over a join, and the block has always asked for a waist in the rim and never a ridge
across the back. Every deck plate still trails the navy's pale lip, thinner than the rest, so the
five plates read as five from a low camera.

```text
UNIT — Treble (pair with Directorate): the Succentor's craft, 16 m — a
cohort that does not come home. Very many, cheap and slow, crewed by
nobody, built on a deck and launched into its carrier's band, which it
never leaves (SIG 8 idle, 14 cruise; a 12-damage gun at 320 m on a 2.2 s
cycle; HYD 30; PR 4 like the hull that built it; 90 hull; 45 m/s; no
price and no yard). The Chorister's cohort plan cut down to a craft:
three lapped tergites, the middle one widest, the fore one's prow closed
and rounded and each of the others coming out narrow from under the plate
ahead and flaring to a pale lip that stands over the plate astern, its
after corners drawn out to points: its carrier's deep armour. An antenna reaches
ahead of the head either side of a needle of a rostrum, with open water
between them: a bare feeler off each shoulder of the fore plate, laid
dead ahead and ended blunt, the two a matched pair. A telson closes a
blunt transom. One small spine-gun off the centreline on the fore plate,
two dorsal spines on alternate sides, and a steel clasp lug either side
of the waist where a cradle's clasps close. No bladder dome, no limbs,
no listening dome, no hatch: nothing a crew would need. Its plan is the
cradle's from the telson to the head, because the Succentor's berths
are cut to that outline; aboard, the antennae lie inside the launch
mandibles, their ends out past the tongue's edges. Nearly black: two
navigation marks, one on each side and never opposite, barely visible.
```

The block was amended in #2271 to the lapped plate the owner picked on #2248
([the target](screenshots/issue-2248/README.md)). A lapped plate is widest at its lip, so the
craft is widest abaft its middle and its clasp lugs stand there, and the Succentor's berths are
cut to that body.

```text
UNIT — Offertory (pair with Hadron Knights): the carrier, 120 m — the two
that are brought up: a deck and no gun, whose two craft leave over the bow
or not at all, so an Offertory launching is an Offertory facing the fight
(SIG 18 idle; 48 cruise ahead, 16.8 on the beam, 4.8 astern; +35 on the
hull at every launch; no gun at all; 520 hull; 58 m/s; PR 2; 420 nodules
and 40 Resonance Crystal; a flight of two Versicles). A deck, a guard and a
grip in plan, bilaterally symmetric. The deck is a flight deck laid over
the fore half of the crown, with two cradles let into it side by side, each
an empty well cut to a Versicle's own plan — point forward, a straight
blade, the swept guard, a narrow grip — with a dark floor and a pale alloy
coaming round it, so the craft that fits the cradle is drawn by the space
it leaves; the deck's prow is chamfered either side of a flat nose, a
launch sill lies along each chamfer ahead of its cradle, and a plain alloy
point stands out ahead of the nose, because there is no gun to put there.
Between the cradles a spine runs forward to the prow with a crystal inlay
let into it. The guard is two crystal-edged blades swept out from under
the deck's after corners, each ground from a ridge to its leading edge,
their leading edges at 45° to the keel — the cone's own 90°, and the craft
launch only into it — and the widest thing on the hull. The grip is a
narrow blade aft with a low ridge down its back and flanks ground to a
knife chine. Four cut crystal stones lie along it in a channel of shadow
indigo, each shorter than the one ahead, and abaft them a raked dorsal fin
stands over it, to the drive prism in the spine, whose base is the stern:
nothing behind the guard to hear. The cradles are built empty: a
craft aboard is the deck's count and not a hull, and a craft in the water
is drawn as itself. Dim at rest but for the two launch sills, a mark on
the deck's nose and one mark astern; under way, sustained glow up the
spine's inlay to the prow and along the guard's leading edges, thrown
forward, faint on the beam and dark astern but for that mark; each cradle
floods for the instant a craft clears it and is dark again — the deck
opening is the one loud thing this hull does, and it does it facing you.
```

```text
UNIT — Versicle (pair with Hadron Knights): the craft, 22 m — the
Offertory's, and the hardest craft in the roster: built by a deck, ordered
by nobody, crewed by nobody, and launched only at what its carrier faces
(SIG 20 idle; 50 cruise ahead, 17.5 on the beam, 5 astern; the energy
class's +10 discharge; 45 at 500 m on a 2.6 s cycle; 150 hull; 80 m/s; PR 2
and no depth drive). A dagger in plan, bilaterally symmetric: a point, a
blade, a guard and a grip. The point is the emitter crystal, standing on
the blade's nose as the bow. The blade is a spar drawn to it along straight
flanks from the guard, with a ridge down its back, two facets a side from a
knife chine, and three pointed crystal stones set along the ridge in shadow
indigo, each longer than the one astern of it. The guard is two swept alloy
bars, each ground from a ridge to its leading edge and crystal-edged, those
edges at 45° to the keel — the Lance's crossguard at a fifth of its span —
each drawn to a point, and the widest thing on the craft. The grip is the
same spar drawn in behind the guard to the drive prism, whose base is the
flat stern and a hand wider than the grip, with a small raked dorsal fin
over it and a raked keel blade under the guard. No
canopy, no hatch, no ports, no marks: nothing on it a crew would need. Its
plan is the Offertory's cradle exactly, less a hand's clearance all round.
Dim at rest but for the emitter crystal at the point; under way, sustained
glow along the guard's leading edges, thrown forward, and dark astern with
no mark; a discharge is a pulse out of the crystal and gone, never a
muzzle flare.
```

## Block 3b — STRUCTURE (one per generation)

Architecture anchors from the Rendering Target and Base Identity sections of
[art-direction.md](art-direction.md); SIG from [units.md](units.md). Replace "vessel"
framing: these are anchored to the seabed.

Two structures have no [units.md](units.md) block, and their figures come from two places
each rather than one: the Vent Tap's working pair from [economy.md](economy.md) §2, the
Bio-Reactor's rendering 50 from [systems-flora.md](systems-flora.md) §2 and §7 — both SPEC
— and each one's *idle* figure from `packages/shared/src/structures.ts`, where it is
TUNABLE. A block below states the pair and cites neither, as the other fifty-one do: a path
is not something a generator can read, and this is the file's one place for saying where a
number came from.

A Bastion is low as well as wide. The conn view stands a structure's y 0 at the 600 m
working depth, 132 m under the drawn sea surface, and a 440 m footprint makes that line
three tenths of the plan; the four Bastions stood 213–258 m and put their crowns in
surface water, so each is pressed in height to 0.29 of its plan, 127.6 m, a hand under the
line rather than on it, its plan and every fitting where they were (#960;
`tools/hull-models/kit.mjs` `holdCrown`). It still crosses at far zoom, where the draw
scale reaches ×4, and wherever the seabed is shallower than 600 m, since `standingY`
lifts a structure onto the floor. The Spire, the Refineries and the Foundry still cross it
at every zoom and were left, by the owner's choice on that issue.

```text
STRUCTURE — Bastion (any faction): the HQ — a large pressure dome with
visible reinforcement ribs, docking collars and external pipework, anchored
to the seabed, and low: its crown stands no higher than 0.29 of its
footprint (127.6 m over 440 m), the dome pressed wide rather than raised
(SIG 35 sustained, the settlement's constant hum). Sustained glow from ports
and working lights; the one building that can never run silent.
```

```text
STRUCTURE — Nodule Refinery (any faction): a rank of upright silos with
conveyor and crusher machinery, seabed-anchored (SIG 65 sustained — the
loudest permanent thing a player owns). Burning bright: floodlit working
surfaces, visible machinery light.
```

```text
STRUCTURE — Foundry (any faction): unit production hall with a recessed
launch bay and gantry cranes (SIG 25 idle, 55 with the line running). Dim
at rest: the forge light across the bay and at its mouth, the bay's guide
lights or rim strips, the gantries' lamps, and the navy's own lamps on the
halls and the mouth — running lights, photophores, veins, seams, ridges or
crystals; the same forge light flooding from the bay when producing.
```

```text
STRUCTURE — Sentinel Turret (any faction): compact static-defence mount and
barrel on a reinforced base (SIG 12 idle). Nearly black — an ambush
predator, navigation marks only until it fires.
```

```text
STRUCTURE — Baffle Barge (pair with Consortium): moored noise-masking
support barge, boxy and over-engineered, ringed with baffle vanes and
acoustic dampening panels (SIG 30 idle). Dim amber running lights.
```

```text
STRUCTURE — Spore Veil (pair with Pelagia): the Veil Mother — a low,
breathing spore bed grown into the seabed: broad overlapping lobes, paired
gill organs with vent slits exhaling a faint haze, slender spore stalks
swaying above (SIG 20 idle — the cloud itself is silent). Nearly dark;
faint bioluminescent breathing lines around the gills, a faint glow in the
haze they exhale, faint vein rings round the lobes and dim lit tips on the
stalks only.
```

```text
STRUCTURE — Cantor (pair with Directorate): listening dome — a grown,
chitinous hemispherical shell studded with hydrophone spines (SIG 35 idle).
Dim red photophore constellation across the dome and round its foot, and a
lamp at the tip of the quill off its apex.
```

```text
STRUCTURE — Sounding Spire (pair with Hadron Knights): tall crystalline
resonance spire, bilaterally symmetrical, pale alloy frame around a violet
crystal core (SIG 80 when active, directional). Dim at rest: the crystal
glowing low from core to apex, the horn tips with it, and running lights
up the frame; burning bright along the crystal when active; heat-shimmer
distortion.
```

```text
STRUCTURE — Vent Tap (any faction): the power source, bolted to a
hydrothermal vent on Thermal Vein ground and never quiet (SIG 55 idle, 75
at full draw — loud precisely where the ground is quiet). A basalt chimney
at the centre with a wellhead clamp and a draw manifold over its mouth,
four radial draw pipes running out to heat exchangers on the corners,
anchor feet into the scorched ground. Burning bright: the vent's ember
mouth under the manifold, floodlit working platforms around the wellhead,
lamps along every pipe run.
```

```text
STRUCTURE — Slipway (any faction): the second yard, the rung — a longer
hall than the Foundry (340 m to its 320) with the slip cut through its
whole length and open at both ends, so a hull is laid at the head gate,
walked down the line under three gantries, and launched out of the mouth
(SIG 30 idle, 70 while the line runs — the loudest line in the base). Two
halls flank the slip, each grown in the navy's own architecture; a keel on
blocks two thirds down the slip. Dim at rest: the line lights along the slip
floor, the gantry working lights and the launch sill; floodlit when a hull
is on the line.
```

```text
STRUCTURE — Bio-Reactor (any faction): the bed's income — the Vent Tap's
argument on living ground, bolted into a kelp holdfast instead of a vent,
and it eats the cover it stands in (SIG 25 idle, 50 rendering). A render
vessel standing over the
holdfast on a low footprint slab, three intake arms reaching out into the
canopy on booms, each ending in a cutter rake and a feed throat that
carries the crop back in; the Biomass outflow off the vessel to a
dispatch hopper; anchor feet driven into the holdfast at the foot of every
arm. Dim at rest: the slab's run lights and one mark on the vessel's
crown. Lit rendering — the three feed throats, the vessel's ports and the
outflow burning while crop is coming in, which is also when the canopy
over it is going. A reactor found quiet has stripped its own bed bare.
```

## Block 4 — ENVIRONMENT (props: no faction, no SIG)

Environment props dress the biomes the terrain grid already declares — they are world
geometry, not agents, so the STYLE block changes: no faction palette, no running lights,
no glow-by-loudness. A prop's light, where it has any at all, comes from the four
world-light families a prop may carry in [style-neon-noir.md](style-neon-noir.md)
"World light" — `vent-ember`, `flora-biolight`, `crystal-seam` and `ore-trace`; the
civic lamp is no scattered prop, and only the arch study's landmark carries it (Block 4b
below) — and intake fails a prop with any other emissive (gate 2's inverted rule).

Every environment prompt is **ENV STYLE + one row of the prop table**, the row expanded
into a sentence or two. Same workflow rules as the roster: one Claude Design conversation
per batch, approve a reference prop first, then generate its biome-mates in the same
session.

```text
ENV STYLE (use for every model in this series — "Echoes of the Abyss"
environment set): Deep-sea terrain prop, a single 3D model on a near-black
abyssal background (#03080E). Natural or ruined form — stone, coral, kelp,
crystal — pressure-scarred and ancient; nothing manufactured, no machinery,
no faction markings. Desaturated, dark, low-luminance materials: this object
is scenery in a lightless ocean and must read darker and quieter than any
vessel. Lighting: one hard cyan rim light (#35E0FF) for the review render
only — the model itself carries no lights and no emissive unless the prompt
says so. Strong readable silhouette from a high 55-degree RTS camera;
low-poly with crisp facets, at most two materials (three for
env-coral-growth and env-nodule-bed: two stones under a light). No text, no water
surface — this stands on the seabed, deep underwater.
```

```text
ENV STYLE, public-microfauna variant (for exactly eight models of the
"Echoes of the Abyss" environment set, the decorative bodies
docs/free-water-slice.md section 5 commissions: env-rim-crab,
env-shoal-fry, env-outer-fish, env-deep-fish, the one large body,
env-rim-ray, the one drifting body, env-drift-jelly, the one body
the High graphics quality alone stands, env-rim-manta, and the one deep
body, env-comb-jelly): everything in ENV STYLE holds — no faction,
nothing manufactured, desaturated dark low-luminance materials, at most
two, crisp low-poly facets, no lights and no emissive — with two lines
changed. The natural form is a living
body rather than stone, coral, kelp or crystal: a crab standing on its
own legs on the seabed, a fish in one still swimming pose, or a medusa
or a comb jelly hanging in one still pose, with nothing under it — no
base, no rock, no stand, no water. "This stands on the seabed" holds for
the crab alone; the five swimmers, the medusa and the comb jelly hang
free in the column, built with their lowest vertex on the ground plane
like every prop, and the runtime hangs each at an authored depth.
Decoration, not an animal of the bestiary: no silhouette borrowed from
a classified predator — nothing coiled to strike, no pack hunter's jaw,
no colossus — no eye that glows, no lure, no lit skin, no photophore in
the file; the deep fish and the
drift jelly each mark six photophore seats as dark facets and the
runtime lights them, as it does the comb jelly's eight comb rows, dark
ridges in its file. The one large body, the rim ray, is held to every
line above at 18 m of span: a grazer of the water and not a hunter — a
broad blunt head, two short cephalic lobes, wings swept back to rounded
tips, a short whip tail, no jaw, nothing swept to a point, no armour —
and nothing of the colossus, under a third of the smallest Sounder. The
one drifting body, the drift jelly, is held to every line above at 6 m
across its bell: one solitary medusa, and neither the Tetherjelly's
colony nor its stipple bell —
a shallow, wide bell, an oblate dome about twice as wide as it is tall,
closed underneath, with a thin margin slightly flared; under the bell's
middle a short core of a few frilled oral lobes hung from one stalk,
well inside the margin, so the bell is the silhouette; no arm, no
tentacle of any length, no open hollow bell, nothing coiled, nothing
ending on a barb — and regular enough about its own vertical axis that
a slow turn about it reads as drifting. The one body the High graphics
quality alone stands, the rim manta, is held to every line above at 18 m
of span, beside the rim ray and never in its place, with two lines more
changed for it alone, its belly's material and its facets, each named
where it falls below: a manta as it is
seen from below, a grazer of the water and not a hunter — a disc about
2.3 times as wide as it is long, its leading edge nearly straight across
the head and swept back in a gentle convex curve, its wings drawn out to
narrow tips that are rounded off, its trailing edge concave toward each
tip and convex toward the body, thin at every edge; a wide mouth slot
across the front of the head, a dark band and no opening, between two
cephalic lobes held forward like paddles and toed in; a thin whip tail
most of the disc's length again, two small pelvic fins and one low
dorsal fin at its root; small dark eyes on the sides of the head. Its
two materials are a dark back and a pale belly, the one pale material
of the set where every other is dark, pale by its ratio to its own
back, its level in the water the runtime's to set; on the belly, five
gill slits a side in two
rows that close toward the tail and a scatter of dark blotches between
and behind them, not mirrored port to starboard, every mark geometry in
the back's material lying a few centimetres proud of the skin. A level
glide with the wings in a shallow upstroke; its file flat-faceted as
every prop's is, but in fine facets with no corner pushed where every
other body's are few and crisp, so that the runtime may draw the skin
with one normal a vertex. No tooth, no jaw, no spine
or barb on the tail, no armour, no photophore seat, and nothing of the
colossus, under a third of the smallest Sounder. The one deep body, the
comb jelly, is held to every line above at 3.5 m across and about 5 m
tall: one solitary comb jelly hanging upright, and neither the drift
jelly's lantern nor the Tetherjelly's dome over a rim — an egg about
1.4 times as tall as it is wide, its blunt end up and its widest a
little over its middle, closed everywhere, its skin sixteen flat gores
from pole to pole; eight comb rows down the middle of every other gore,
45 degrees apart, from near its upper pole to about four fifths of the
way down, each a ladder of short dark plates lying across its row and
raised a few centimetres proud of the skin, widest at the egg's widest
and dying away toward the mouth, the last fifth of the egg bare; a
shallow dimple at the upper pole where the rows close; a small flat
under the lower pole with a dark mouth slot across it, a band and no
opening. No bell, no margin, no lip, nothing under it, and nothing that
trails: no tentacle, arm, strand or streamer of any length; no open
hollow, so no view of it shows a bell's crescent; no photophore seat,
its comb rows being what the runtime lights; and regular enough about
its own vertical axis that a slow turn about it reads as drifting.
```

The variant is the scoped amendment [free-water-slice.md](free-water-slice.md) §5 asks of
this block for #1711, under the licence [bestiary.md](bestiary.md) §3 writes: four public
decorative bodies, environment geometry with no SIG, entity, yield, collision or response
to anything, never a scenic copy of a hidden gameplay animal, and a fifth, the rim ray
(#1777), one large body for the opening frame, where none of the four reads (a 4 m fish
draws 5 px at 900 m), and a sixth, the drift jelly (#1837), one drifting body for the
High graphics quality's life, which the owner commissioned in session on 20 November
2026: one medusa under a seventh as wide as a single stipple bell of a Tetherjelly field
([map-visuals.md](map-visuals.md) §8). Its clause first drew it away from that figure in
every line, a bell taller than a hemisphere over lappets and thick arms. The owner's
target of the same day is a shallow dome over a plain margin, which the stipple bell also
is, so the clause now names that shape and what still stands between the two: its size,
its closed underside, its oral core, and that its file carries nothing that trails. The
seventh is the rim manta (#1867), the one body the High graphics quality alone stands,
for the look #1637 is building. The owner named its target in session on 21 November 2026, a photograph of a manta's belly
against the light ([issue-1867](screenshots/issue-1867/README.md)), and took three calls
with it: the photograph is committed as the target, the manta is a new model and the rim
ray's file does not change, and it keeps the ray's 18 m. So its clause is written from
that frame, the plan, the head, the belly and the tail, and it is the one clause that
asks for a pale material and for marks on a skin. That changes two lines of ENV STYLE
for this body alone, and the clause names both: "desaturated, dark, low-luminance
materials" for the belly, whose hex is 3.9 times the next palest in the props' table,
and "low-poly with crisp facets" for a skin of 1,880 unpushed triangles meant to be
smoothed. Both are the author's calls, taken in the open on #1867 for the owner's
target, and wait on the owner. The readings each was taken against are written where
the call falls: the token's in [style-neon-noir.md](style-neon-noir.md) "The props",
and the facets' in [art-direction.md](art-direction.md#a-manta-shows-its-belly), "Its
skin is smooth". So does a third, which is the runtime's: at the High
graphics quality the belly is lifted to a register of its own, over a body's and over a
vessel's cladding ([art-direction.md](art-direction.md#a-manta-shows-its-belly)), so
of this block's checklist the manta's belly does not answer "darker and quieter than any
vessel", and whether it may not is the owner's glance at the frame. The
eighth is the comb jelly (#1858), the one deep body, which the owner commissioned in
session on 27 November 2026 for the water under 400 m at the High graphics quality: "a
comb jelly, an upright egg with eight lit comb rows and no strands". Its clause draws it
away from the lantern in every line, tall where the lantern is wide, closed and bare
where the lantern has a margin and a core, and with nothing for the runtime to hang a
strand from. The variant
covers those eight slugs and nothing else — no other floating prop, no
gameplay fauna — and the rest of ENV STYLE
binds them as it binds a crag. All eight rows carry Light `none`, the deep fish, the
drift jelly and the comb jelly included. The deep fish's
photophores are the runtime's, at most six soft rung-5 dots on the public-life channel
([style-neon-noir.md](style-neon-noir.md) "World light") or, at the High graphics quality,
six points of world light, and its file marks where they sit
with six named `photophore_NN` facets in the body's own material, 2 cm proud and
non-emissive, so #1713 reads the seats off the file rather than inventing them (the
owner's call, 3 November 2026). The drift jelly's file marks six the same way, under the
same names, evenly round its bell's margin, in its second material and not the bell's
own, for the runtime to light at the High graphics quality; what light a seat takes
there, and what the runtime hangs from the margin, is the runtime's and
[art-direction.md](art-direction.md)'s to say, and nothing in the file. The comb jelly's
file marks no seat: its eight comb rows are eight named nodes, `comb_01`..`_08`, dark
ridges in its second material, and the runtime reads each row's line off its node and
lights it at the High graphics quality. The swimmers, the medusa and the comb jelly are
built as every prop is, lowest vertex on
y = 0 (`seabed.mjs` `stand`), and the fixture hangs each at its listed depth; nothing in
the file says where in the column it belongs (the owner's call of 3 November 2026 too). Their
footprint is the body's length, the slice's canonical size; the crab's is its spread
across the legs, the ray's and the manta's their wingspan, the jelly's the width of
its bell across its margin, and the comb jelly's the width of its egg across its girdle.

```text
ENV STYLE, dead-works variant (for exactly three models of the "Echoes
of the Abyss" environment set: env-wreck-hauler, env-dead-pipeline and
env-mining-rig): everything in ENV STYLE holds — dark, desaturated,
low-luminance materials, darker and quieter than any vessel, low-poly
with crisp facets, at most two materials, no lights and no emissive, no
text, standing on the seabed — with one line changed. The form is a
manufactured work and not stone, coral, kelp or crystal: plate, frame,
pipe, lattice. And it stopped long ago: broken, listing, half buried,
grown over, silt drifted against it. No faction's palette, silhouette
grammar or markings on it. Nothing on it reads as a live hull from the
55-degree RTS camera, or as a structure a player could own: no whole
hull outline, no symmetric intact plan, no lamp or lamp housing, no
mast with a light on it, no propeller, nothing that turns, nothing that
looks maintained.
```

The second scoped variant is #2371's, for the three things
[environments.md](environments.md) "Environmental Storytelling" asks of the ground that
ENV STYLE's "nothing manufactured, no machinery" refuses: the wreck, the dead pipeline
and the abandoned rig. It covers those three slugs and nothing else, and the rest of
ENV STYLE binds them as it binds a crag. The other two things that section names, the
chitin growth and the crystal shrine, need no variant: one is grown and the other is
stone and crystal in a ruined form, two of its seven stones down, so both stand under
ENV STYLE's "natural or ruined form".

The prop table — one row per asset, with the numbers intake and the registry check.
`Footprint` is the canonical scale hull-intake sizes against (`--footprint-m`) and the
runtime draws at, taken over the parts' own boxes rather than their vertices (#876);
`Height` is the vertical silhouette the 55° camera actually reads, by intake's measure
(`sizeM.height`) at the row's footprint — a single figure is the approved model's to the
metre (to the centimetre for the eight decorative bodies), a range the band a generated one lands in; `Tris` is the per-instance budget;
`Light` names the licensed world-light family, `none` meaning any emissive fails intake:

| Biome | Slug | Footprint | Height | Tris | Light |
| --- | --- | --- | --- | --- | --- |
| Thermal Veins | `env-vent-chimney` | 12 m | 25–40 m | ≤ 800 | `vent-ember`, tip only |
| Thermal Veins | `env-vent-basalt` | 15 m | 8 m | ≤ 400 | none |
| Kelp Forest | `env-kelp-cluster` | 18 m | 60–80 m | ≤ 400 | `flora-biolight`, tip points |
| Kelp Forest | `env-kelp-stand` | 120 m | 40 m | ≤ 9,000 | `flora-biolight`, tip points |
| Kelp Forest | `env-coral-tower` | 15 m | 25–35 m | ≤ 600 | none |
| Abyssal Trench | `env-trench-spire` | 20 m | 40–60 m | ≤ 600 | none |
| Abyssal Trench | `env-trench-slab` | 25 m | 14 m | ≤ 300 | none |
| Resonance Field | `env-resonance-crystal` | 12 m | 18–30 m | ≤ 600 | `crystal-seam` |
| Resonance Field | `env-resonance-pylon` | 10 m | 31 m | ≤ 500 | none |
| Coral Ruins | `env-ruin-block` | 25 m | 15–25 m | ≤ 400 | none |
| Coral Ruins | `env-ruin-dome-shard` | 40 m | 16 m | ≤ 600 | none |
| Coral Ruins | `env-coral-growth` | 12 m | 10 m | ≤ 400 | `flora-biolight`, tip points |
| Rock (any biome) | `env-rock-crag-a` / `-b` | 30 m | 30–50 m | ≤ 500 | none |
| Open Water | `env-open-boulder` | 12 m | 6 m | ≤ 300 | none |
| Resource field (any biome) | `env-nodule-bed` | 12 m | 2 m | ≤ 240 | `ore-trace`, glint facets |
| Crater garden floor | `env-rim-crab` | 2 m | 0.60 m | ≤ 400 | none |
| Crater garden, suspended | `env-shoal-fry` | 0.5 m | 0.15 m | ≤ 180 | none |
| Crater bowl and garden, suspended | `env-outer-fish` | 4 m | 1.69 m | ≤ 600 | none |
| Crater deep pocket, suspended | `env-deep-fish` | 2 m | 0.84 m | ≤ 400 | none |
| Crater rim approach, suspended | `env-rim-ray` | 18 m | 4.05 m | ≤ 800 | none |
| Crater open water, suspended | `env-drift-jelly` | 6 m | 4.11 m | ≤ 700 | none |
| Crater rim approach, suspended, High alone | `env-rim-manta` | 18 m | 2.04 m | ≤ 4,000 | none |
| Crater rim, suspended under 400 m, High alone | `env-comb-jelly` | 3.5 m | 5.00 m | ≤ 700 | none |
| Industrial scrap (any biome) | `env-wreck-hauler` | 80 m | 14 m | ≤ 2,400 | none |
| Industrial scrap (any biome) | `env-dead-pipeline` | 70 m | 6 m | ≤ 1,000 | none |
| Industrial scrap (any biome) | `env-mining-rig` | 36 m | 44 m | ≤ 2,000 | none |
| Directorate leavings (any biome) | `env-chitin-growth` | 22 m | 16 m | ≤ 900 | none |
| Knights' leavings (Resonance Field) | `env-crystal-shrine` | 24 m | 18 m | ≤ 1,100 | `crystal-seam`, centre crystal's seams |

Four heights moved to their approved models (#879): the trench slab from 10 m, the
resonance pylon from 25 m, the dome shard from 20 m to 14 m and the coral growth from
8 m; #883 then moved the shard's again, to its new file's, and #1532 the growth's to
10 m, its lit tips' corners now the top of its box. The
footprint is the scale, and the height follows it. The pylon and the growth were drawn to
the old figures, and the fit to their footprints stretched them (`seabed.mjs` `stand`).
Since #876 the runtime draws at intake's measure, so a row's height is what the game
draws before the registry's scale jitter.

`env-ruin-dome-shard` was a whole closed dome until #883, sixteen meridians round, which
its slug and the checklist's "nothing that could be mistaken for a structure" both refuse.
It is now a broken piece of one: 130° of a 44 m dome's foot, the shell torn to a jagged
top, four ribs that each stop under, past or short of the tear, and its fallen pieces
inside the arc. It is authored as a formula in
`tools/hull-models/props/ruin-dome-shard.mjs` rather than ported from an export, and its
row's height is what that file measures.

`env-kelp-stand` is the dense stand of forty-metre stalks that
[free-water-slice.md](free-water-slice.md) §5 commissions for the crater fixture's garden
flanks (#1712), beside the retained cluster, which it leaves unchanged. It is twelve clumps
across a 120 m plan — a holdfast with four open-ended stalks rooted on it, 48 thin stems
in all whose rings wander as they climb, leaning down-current as the cluster's stipes do,
with nineteen or twenty ribbon fronds to a stem along its whole height, 936 in all, each a
strip of four quads on a path that rises off the stem, streams down-current and twists,
which is what reads as kelp; and no vertex stands more than 60 m from its centre, so at
any heading the stand keeps inside the 120 m footprint the fixture's ground checks take
about its slot, though a sway swings a top vertex past that fence by up to 1.35 times its
registry `swayM` along its length and 0.4 times across it, 4 m like the cluster's, which
§5 counts at the clearing's edges (#1773) — with
open water between the clumps, so it reads as forest and never as a wall: no canopy, and
nothing wider than a holdfast on the ground. Its budget is 9,000 rather than the 800 the
registry fences, by the owner's decision on #1712: the fixture is a development slice for
map design patterns, and the owner's reference is a kelp forest's long curling fronds on
few, full columns. Twelve tips carry
`flora-biolight`, one at the head of each clump's tallest stalk, the cluster's `biolight`
to the digit. It is authored as a seeded formula in `tools/hull-models/props/kelp-stand.mjs`
with no export behind it, as the nodule bed is, and its row's height is what that file
measures. Its 120 m and 9,000 triangles are the stand-only allowances #1713 adds to the
registry checks when it registers the row with no biome scatter, so only the fixture's
authored list places it; intake takes `--max-tris 9000` for this row, over its default of
800.

`env-rim-crab`, `env-shoal-fry`, `env-outer-fish` and `env-deep-fish` are the four public
decorative bodies [free-water-slice.md](free-water-slice.md) §5 commissions for the crater
fixture (#1711), `env-rim-ray` the fifth, the one large body #1777 adds for the
opening frame, `env-drift-jelly` the sixth, the one drifting body #1837 adds for the
High graphics quality's life, `env-rim-manta` the seventh, the manta #1867 adds for
the same quality's Close camera, and `env-comb-jelly` the eighth, the one deep
body that #1858 adds for the same quality's water under 400 m, under the variant above
and nothing else; the Footprint
column is the slice's canonical size for each, the crab's its spread across the legs, a
fish's its length, the ray's and the manta's their wingspan, the jelly's the width of
its bell and the comb jelly's the width of its egg, every row's Light is `none`, and
their Height is the file's to the centimetre.
All eight are one grammar in `seabed.mjs` ("The microfauna"): a body is a `shaft`, a closed
run of corner rings whose band quads are cut on mirrored diagonals, and on seven of the
eight each corner is pushed and slipped a little by a seeded stream, so the skin is crisp
facets and not a lathe. The manta's corners are not pushed: its skin is fine facets for
the runtime to smooth (its own paragraphs, below). Everything flat on a body is a `blade`, a thin closed slab on a convex outline,
rooted through the skin the way the kelp stand's fronds root through their stalk — a
dorsal or anal fin is a `median`, its plane yawed to its own root chord so it follows a
body that bends and tapers under it, and each script samples every median root along its
whole length and refuses one with a point outside the closed body; a fish's eye is a
`lens`, a dark six-sided pyramid seated on one band quad of the skin, that no light
touches. A fish's corners mirror port to starboard, so its two eyes do, which each
script asserts. The three fish differ in proportion and fin plan and in nothing else; the
ray is the same shaft laid across its span, its rings chord sections rather than girths
(`wingBody`), mirrored port to starboard triangle for triangle; the jelly is the same
shaft stood on end, as the crab's shell is, run on round its margin and back in under its
lip, with the shaft again for its stalk and for each oral lobe, a folded leaf's section
standing where a body has a girth, and having no port and starboard it mirrors about
nothing: its band quads are all cut the same way round. Those two skins are the two a
point taken for inside cannot wind, so they are stitched by their rings' order
(`shaft` `wound`), and the script holds every part to a closed skin facing out.
The manta is the ray's `wingBody` again at four times the facets, each station's section
its own, and it adds the two things its belly asks: its closed skin goes out as two
meshes, the bottom facets and the top (`cleave`), and its marks are flat outlines thrown
onto the belly's facets and cut along every facet edge they cross (`drape`), where a
`seat` is one lozenge on one quad.
The comb jelly is the shaft stood on end once more, an egg whose last fan turns down
into a dimple, so it is the third skin stitched by its rings' order and held closed and
facing out; and it adds the one noun its rows ask, a `comb`: a run of low pyramids on
rectangles down one line of a skin, each sunk under the skin at its rim and proud of it
at its apex, open underneath as a `lens` is, and each its own mirror about the plane of
the line it stands on.
Every one of the eight is authored as a seeded formula in its script with no export behind
it, as the nodule bed and the kelp stand are. Three tokens were added for the kit,
`carapace`, `fish-flank` and, for the manta's underside alone, `fish-belly`
([style-neon-noir.md](style-neon-noir.md) "The props"); the second material on each of
the first six is `stone_dark`. The jelly adds no third: its bell wears `fish-flank` and
the rest of it `stone_dark`. The manta wears no stone: `fish-belly` under `fish-flank`.
The comb jelly wears the jelly's pair: `fish-flank` on its skin, `stone_dark` on its
comb rows and its mouth.

`env-rim-crab` is the one that stands. A shell of three ten-cornered rings stood on end —
0.73 m long by 0.97 m across at its widest in the file, wider across than long, knuckled by
the stream and fanned to a point under and a crown over — on eight legs of three
three-cornered rings each, from a hip under the shell out and up to a knee over its rim
and down to a point on the floor, the arch a spider crab's legs make, which is what reads
as crab from the 55° camera and not as a stone with legs: the shell is half the 2 m span
and the legs are the rest of the silhouette. Two claws reach forward, an arm of three
four-cornered rings each to a wrist, a six-cornered hand with its fixed finger out of it
and a four-cornered dactyl hinged through the hand's upper forward corner and held open,
the starboard claw 1.15× the port; two eyestalks rise off the front of the rim.
`carapace` on the shell, claws and eyestalks, `stone_dark` on the legs; 316 triangles;
0.60 m tall at its 2 m, its eight tips on y = 0. Authored in
`tools/hull-models/props/rim-crab.mjs`.

`env-shoal-fry` is one fish of a school; the runtime instances twenty-four. A sprat's
plan — a slender, flat-sided body a quarter as deep as it is long, seven six-cornered
rings from a nose point to a flat-capped peduncle, one triangular dorsal fin amidships, a
small anal fin, two triangular pectorals laid aft along the flank 15° out, and a forked
tail of two lobes rooted in the peduncle 2 mm apart, each a blade 1.5 cm across at the
root widening to 2.95 cm at its end; two lenses for eyes on the beam facet of the head's first band, 8.9 mm
in radius, capped at 0.45 of that facet's shortest edge so neither stands past the head.
Six corners a ring where the outer fish has ten, because the school is the shape and not
the fish. The still swimming pose is the axis's bend to port from a third of the way back.
`fish_flank` on the body, `stone_dark` on the fins and eyes; 150 triangles; 0.15 m tall
(0.1483) at its 0.5 m, the lower tail lobe's end on y = 0. Authored in
`tools/hull-models/props/shoal-fry.mjs`.

`env-outer-fish` is the heavy cruiser of the open bowl, the largest of the three, a
grouper's plan and deliberately not a hunter's, since it swims at 700–1,000 m inside the
Draymaw's band: a deep body of nine ten-cornered rings, deepest a third of the way back,
one long dorsal fin of eight corners running half the back from u 0.26 to 0.80 — low along
the front, rising to a rounded lobe at the rear and raked off its trailing edge, its plane
yawed to its root chord so it follows the back through the bend — a rounded anal fin,
rounded paddles for pectorals laid aft along the flank, a small rounded pelvic pair, and a
broad shallow-forked tail of two five-cornered lobes whose aft corners are what makes it
4 m; two lenses for eyes on the beam facet of the head's second band, 8.0 cm in radius.
The pose is the axis's bend to port from 40 % of the way back, the peduncle 0.19 m off
the nose's line and the lobes in the plane of its tangent. `fish_flank` on the body,
`stone_dark` on the fins and eyes; 342 triangles; 1.69 m tall at its 4 m, the anal fin's
foot on y = 0. Authored in `tools/hull-models/props/outer-fish.mjs`.

`env-deep-fish` is the fish of 2,000 m, a grenadier's plan: a large blunt head with a
large lens of an eye (3.32 cm in radius, on the facet above the beam of the head's first
band), the body of ten eight-cornered rings deepest just behind it and drawn out to a whip
of a tail fanned to a point with no caudal fin at all, a tall narrow first dorsal, a long
low second dorsal and anal running the tail in three blades each — 2 cm apart at the root,
each raked off its trailing edge and each yawed to its own root chord, so every straight
root stays inside a whip that tapers and sways under it and the run reads as one fin
stepping down — pectorals and a thin pelvic pair under the throat. The pose is the whip's sway to starboard. The six photophore seats
are `photophore_01`..`_06`, lozenges of 3 by 1.6 cm in the body's own `fish_flank`, each
2 cm proud of the lower-flank facet it sits on — the facet below the beam — and facing its
way, in a row along the lower flank from behind the pectoral's root to over the anal fin's
front: on the point of each facet's cut diagonal at u 0.254, 0.360 and 0.480 of the length
back from the nose (x 0.493, 0.280 and 0.041 with the nose at +1), `_01`–`_03` on port
(−z) and `_04`–`_06` on starboard at the mirrored skin points, nose to tail (the skin
points mirror to 1e-6; a lozenge's centre differs from its partner's by up to 2 mm in x,
since a band in the bend is sheared); the script asserts all six, dark, 2 cm off their
facet by the file's triangles, and the skin points mirrored. `fish_flank` on the
body and seats, `stone_dark` on the fins and eyes; 304 triangles; 0.84 m tall at its 2 m,
the pelvic fins' tips on y = 0. Authored in `tools/hull-models/props/deep-fish.mjs`.

`env-rim-ray` is the one large body, a broad ray gliding over the crater's outside rim
for §9's opening frame, where the eye stands above the Lid and a canonical body draws
5 px: at 18 m of span it draws 26–30 px from 810–930 m. A manta's plan and deliberately
not a hunter's: one `shaft` laid across the span, nineteen twelve-cornered rings from the
port wingtip through the centreline to the starboard one, each a lens section — the
leading edge, five corners over the top, the trailing edge, five under, the top taking
0.6 of the thickness so a shallow hump rises over a flatter belly — the chord 8.7 m at
the centreline and 1.1 m at the last ring, fanned to the tip points at ±9 m; a broad
blunt head, its leading edge nearly straight across to ±2.2 m and swept back from there
to rounded tips, the trailing edge concave; the body 1.51 m thick at the centreline,
0.16 m at the last ring. The still pose is the wings mid-stroke, tips raised: the chord
line climbs from 0 at the centreline to 3.15 m at the last ring and 3.45 m at the tips,
which with the hump is all the vertical silhouette a level body shows the opening: its
eye, pitched 15°, looks down a 21° sightline at the ray, so the plan is foreshortened to
0.36 of its depth. The file stays level; the fixture banks it 30° into its turn and
starts its loop where that bank turns its back to the eye
([free-water-slice.md](free-water-slice.md) §5, #1780). Two short cephalic lobes forward of the head at
z ∓1.38, paddles of four six-cornered rings each, 2.0 m long and wider than deep,
flat-capped; a short whip of a tail from inside the trailing edge, four four-cornered
rings fanned to a point, 3.7 m of it showing, drooping 0.34 m; two lenses for eyes on the
head's shoulder where it drops to the wing, 0.20 m in radius. No jaw, no fin swept to a
point (the wings round off through a short fan to their tip points, the lobes are
flat-capped, and the whip alone ends on one), no coil, no armour, no lure, no eye that
glows, and under a third of the smallest Sounder. Port rings mirror starboard ones triangle for triangle, so the eyes
mirror exactly, which the script asserts. `fish_flank` on the body, `stone_dark` on the
lobes, tail and eyes; 586 triangles; 4.05 m tall (4.0482) at its 18 m, 13.60 m long from
the lobes' ends to the tail's, the belly at the centreline on y = 0 and the body's
mid-plane 0.756 m over it. Authored in `tools/hull-models/props/rim-ray.mjs`.

`env-drift-jelly` is the one drifting body, a solitary medusa hanging in the crater's open
water, and not the Tetherjelly. That is a colony of the bestiary and a mark of the
tactical layer: stipple bells of 22 m radius, each a dome, a rim and trailing
tentacles in dots ([map-visuals.md](map-visuals.md) §8), drawn today as a dome 16 m high
over a plain rim with six tentacles 44 m long hung evenly round it at 0.55 of its radius
(`faunaStipple.ts`, its TUNABLE figures), and at Tier 3 as a bell over three tethers
(`faunaAgentStipple.ts`). The Hollow's figure, in that second file, is an open crescent.

This is the slug's second shape. The first was a helmet's bell 4.56 m tall over twelve
lappets and five arms up to 6 m long, 10.97 m in all, drawn away from the stipple bell in
every line, and in the crater it read as a pewter helmet over long dark arms. The owner
named the target the same day, the jellies of the High slice's target frame
([issue-1799](screenshots/issue-1799/README.md)): a shallow, wide bell about twice as wide
as it is tall with a soft thin margin, no solid arm under it, a textured middle under the
dome, and tentacles that are strands of beads of light. The strands are the runtime's to
draw, as world light, and [art-direction.md](art-direction.md)'s to say; the file carries
none. A dome over a margin is the stipple bell's own figure, so this shape stands nearer it
than the first did, and what stands between the two is narrower: one animal under a
seventh of a stipple bell across; a body of the world layer at High alone and never a
stipple; closed underneath, a dish 0.50 m deep and no hollow, so no view of it is an open
bell's crescent; a stalk and five folded lobes under its middle, which neither figure has;
and nothing in the file that trails. Its six seats stand evenly round its margin, and six
round a rim is the stipple bell's count: what the runtime hangs from that margin, and how
many, decides how near the whole comes to that figure, and that is
[free-water-slice.md](free-water-slice.md) §5's and the owner's to say.

The bell is one `shaft` stood on end, six eighteen-cornered rings fanned to an apex point
above and, under the lip, in to the middle of the underside. In the order the skin runs:
the ring under the lip at y 1.56–1.57 and 2.54–2.58 m from the axis; the margin's edge,
the bell's widest ring and its lowest, at y 1.40–1.41 and 2.99–3.02 m; the waist at y
1.66–1.69 and 2.77–2.81 m; and the dome through 2.46–2.52 m at y 2.61–2.64, 1.88–1.93 at
3.41–3.44 and 1.01–1.03 at 3.93–3.95 to the apex at 4.11. It stands 2.70 m from margin to
apex on 6.00 by 5.92 m, 0.45 as tall as it is wide, where the first shape was 0.77–0.80
and the stipple dome is 0.36. The lip flares 0.21 m outward over its 0.27 m of height and
thins from 0.19 m under the waist to an edge. Its facets look 36–43° above the level and
the dome's four bands 15–19°, 34–38°, 58–61° and 80–81°, so the wall over the lip is the
steepest thing on the bell and nothing overhangs. The underside climbs from the edge to
its middle at y 1.91, 0.50 m over the margin's edge and 2.20 m under the apex. Every
corner is pushed by up to 0.5 % of its radius at the margin's edge and 1.6 % at the dome's
last ring and lifted by up to 1–1.5 cm, and no more: the target's bell is round, and the
runtime smooths the facets' normals where it draws the bell as a membrane, while the file
keeps them flat as every prop's are.

Under the bell's middle stands the manubrium, a stalk of three eight-cornered rings from
inside the bell to a mouth 0.50 m under the margin's edge, y 0.90–2.14, no more than
0.37 m from the axis. Round it hang five oral lobes, each a pleated leaf 8 cm thick with
its broad face outward: a shaft of four rings, each a zigzag strip of eight corners,
0.17–0.18 m across at its root inside the stalk and 0.43–0.45, 0.59–0.64 and 0.43–0.48 m
across under that, folded three times along its length, and fanned to an end 135–153°
wide. They root 0.22 m from the axis at y 1.52, on bearings 6.8°, 74.7°, 147.2°, 221.0°
and 292.3° from +x toward +z, on gaps of 68° to 75° with no two alike, and are 1.52,
1.05, 1.27, 0.94 and 1.16 m long: their ends hang 1.41, 0.94, 1.15, 0.83 and 1.04 m under
the margin's edge, and the longest is the lowest point of the file. None reaches further
than 0.75 m from the axis, a quarter of the bell's 3.02, so the bell is the silhouette on
every bearing. None coils, none ends on a spike or a barb, and there is no arm: the first
shape's five are gone, and its twelve lappets with them. A medusa has no bow: the still
pose is the hang, and a slow turn about the bell's axis reads as drift.

The six photophore seats are `photophore_01`..`_06`, lozenges of 30 by 16 cm in
`stone_dark`, the core's material and not the bell's as the first shape's were, each 2 cm
proud of the lip facet it sits on and facing its way, its long way round the rim: one on
every third facet of the lip, where a medusa carries its marginal sense organs, on the
middle of the facet's cut diagonal, at y 1.544–1.560, 0.14 m over the margin's edge, and
2.85–2.89 m from the axis. They stand on bearings 209.64°, 269.62°, 329.65°, 29.61°,
89.62° and 149.62°, 60° apart within 0.05°, in one continuous round, `_01`–`_03` on port
(−z) and `_04`–`_06` on starboard; in the file, (x, y, z) −2.507, 1.549, −1.427; −0.018,
1.548, −2.860; 2.493, 1.555, −1.459; 2.493, 1.560, 1.415; 0.020, 1.545, 2.864; and −2.459,
1.544, 1.442. Each faces 37–42° above the level, the lip's own way. A far eye at the conn
camera's 55° has four or five of the six centres in its sight on every bearing, a level
one three or four, and one 10° to 35° under the level, where the Close camera stands, two
or three: the bell's own wall stands before the rest. The script asserts all six: dark, in
`stone_dark`, 2 cm off the bell's skin by the file's triangles, within a degree of 210°,
270°, 330°, 30°, 90° and 150° and three a side, each measured where the runtime reads it,
at the middle of its node's box. It asserts as well that the manubrium's top ring lies
inside the closed bell and every lobe's root ring inside the manubrium, that every part is
a closed skin facing out, that the bell stands 2.6 to 3.0 m over its margin and no facet
of it from the margin up looks below the level, that nothing under it reaches 0.45 as far
from the axis as the bell does or hangs 2.5 m under the margin, that every lobe's end
opens wider than 120°, and that the longest lobe's end alone is on y = 0.
`fish_flank` on the bell, `stone_dark` on the manubrium, the lobes and the seats; 594
triangles; 4.11 m tall (4.1075) at its 6 m, 6.00 m along x and 5.92 across z, which is the
bell's own box; the bell's axis stands 1 mm off the origin, and no vertex more than 3.02 m
from it, so turned to any heading the body keeps inside a circle 6.04 m across; the bell's
mid-height, half way from its margin to its apex, is y 2.76. Intake takes
`--footprint-m 6 --max-tris 700` for this row, under its default of 800, and no
`--world-light`. Authored in `tools/hull-models/props/drift-jelly.mjs`.

`env-rim-manta` is the one body the High graphics quality alone stands, a manta gliding
over the crater's rim for that quality's low Close camera, the eye that sees a belly
([issue-1867](screenshots/issue-1867/README.md)). It stands beside `env-rim-ray`, which
keeps the opening frame and every frame Low draws, and it is the target photograph's
animal where the ray is a ray's plan at 26–30 px: the same `wingBody` across the same
18 m, forty-seven twenty-cornered chord sections where the ray has nineteen of twelve,
each station's section a blend of a blunt head's and a thin wing's, and no corner pushed,
since the runtime draws this skin with one normal a vertex and a pushed corner would
smooth into a lump. Its budget is 4,000 rather than the 800 the registry fences, as the
kelp stand's is 9,000: one body, stood by the High quality alone and near the eye, whose
facets are all the curvature it has. The stand's figure is the owner's decision on #1712;
this one is the author's call, taken in the open on #1867 and waiting on the owner's
word.

The plan is a disc 2.28 times as wide as it is long, a 7.90 m chord at the centreline
under 18 m of span. The leading edge is straight across the head to within 3 cm as far as
±1.2 m and swept back from there, bowed at most 0.49 m forward of the straight line from
the head's corner to the tip. The chord is 5.38 m at ±3.4 m, 2.77 at ±5.7, 0.88 at ±8.05
and 0.20 at the last ring, a drawn-out tip rounded off through five stations in its last
0.95 m. The trailing edge runs forward from the tail's root to its forward-most point at
±7.65 m and 0.28 m back again to the tip's last ring, so it is convex toward the body and
concave toward each tip. The body is 1.50 m thick at the centreline, a hump 0.90 m over
the chord line and a belly 0.60 m under it that is flat from 0.18 to 0.40 of the chord,
1.12 m at ±2.0, 0.57 at ±3.4, 0.13 at ±8.05 and 4.5 cm at the last ring, and every
trailing edge is a knife. The still pose is a level glide in a shallow upstroke: the
chord line is level from the centreline to ±2.3 m, 0.12 m up at ±4, 0.46 at ±6, 0.98 at
±8 and 1.40 at the tip points, 0.39 m of that in the last tenth of the half-span where
the tenth before climbs 0.26. The head, the mouth, the gills, the eyes and the tail's
root all stand on the level centre body, inside the ±2.3 m where the runtime's stroke
starts, but for the outer centimetre of each eye, which reaches ±2.31 and which the
stroke lifts by under a tenth of a millimetre.

Two cephalic lobes are held forward either side of the mouth, each a shaft of seven
eight-cornered rings from a root inside the head to a small ring fanned shut: 1.90 m ahead
of the mouth's line, a paddle 0.74 m across and 0.20 m deep at its widest, toed in 0.37 m
at its end. The tail is a whip of six six-cornered rings fanned to a point, 6.20 m of it
past the trailing edge, 0.78 of the chord, a plain taper from 0.12 m in radius with no
spine and no barb. Two small pelvic fins lie flat either side of its root, rounded blades
1.01 m long that end 0.46 m aft of the trailing edge, and one low dorsal fin stands on
the back over it, 0.27 to 0.35 m over the skin. The eyes are two lenses 0.15 m in radius
on the sides of the head just outboard of the lobes' roots, at z ±2.17 m, on the facet
under the leading edge, which is the belly's, so each reads dark on pale.

The closed skin goes out as two meshes parted along its leading and trailing edges,
`back` in `fish_flank` and `belly` in `fish_belly`, 940 triangles each, and everything
dark on the belly is geometry in `fish_flank` laid on the belly's own facets, cut along
every facet edge it crosses and drawn 4 cm back off the skin, no less than 3.86 cm from
it anywhere. The mouth is a slot 2.40 m wide and 0.28 m tall across the front of the
head between the lobes, on the facets under the leading edge: a dark band and no opening.
Five gill slits a side stand in two rows that close toward the tail, 1.24 m apart at the
first pair's inner ends and 0.72 at the fifth's: bands 1.30, 1.24, 1.17, 1.09 and 1.00 m
long and 14 to 11 cm wide at the middle, each bowed 7 cm forward with its outer end swept
12° aft, and each port slit its starboard one's mirror. Seventeen blotches of 0.25 to
0.70 m lie between the rows and behind them, three between the slits, nine on the belly
aft of them, three under the starboard wing's root and two under the port's, drawn from
the script's seeded stream and not mirrored, as the target's are not. The script asserts
the eyes and the gills mirror, no blotch is another's mirror, every mark landed whole on
the belly and stands off it, every root lies inside the closed body, the skin is closed
and faces out, and nothing is emissive.

No tooth, no jaw, no spine or barb, no armour, no lure, no eye that glows, no photophore
seat, and under a third of the smallest Sounder. `fish_belly` on the underside's skin,
`fish_flank` on the back, lobes, tail, fins, eyes and marks, the flank at 0.199 of the
belly's linear luminance; 2,689 triangles; 2.04 m tall at its 18 m, the tip points its
top; 16.00 m long from the lobes' ends to the tail's, so the span is the footprint and
what the runtime scales by. A mark on the flat of the belly is the lowest point, on
y = 0, the belly itself is at y 0.04, and the body's mid-plane stands 0.79 m over the
origin. Intake takes `--footprint-m 18 --max-tris 4000` for this row, over its default of
800, and no `--world-light`. What the target shows that the file does not carry: the
grey that deepens toward the wings' trailing margin and tips, which is shading and no
shape; the pale undersides of the lobes and the pelvic fins, which the file builds whole
in `fish_flank`, so from below the lobes are two dark paddles ahead of a pale head and
the pelvic fins two dark tabs at the tail's root; and the light behind the body. What the runtime does about each, and what it leaves, is
[art-direction.md](art-direction.md#a-manta-shows-its-belly)'s to say. Authored in
`tools/hull-models/props/rim-manta.mjs`.

`env-comb-jelly` is the one deep body, a solitary comb jelly hanging upright in the
crater's open water under 400 m, and not the lantern. The drift jelly is a bell 0.45 as
tall as it is wide over a flared margin, with a stalk and five lobes under it and six
seats round its lip for the runtime to hang strands from. This is an egg 1.42 times as
tall as it is wide, 4.98 m on 3.50, with one girdle and no margin, nothing under it and
nothing that trails. It is not the Tetherjelly either, whose stipple figure is a dome
over a rim with tentacles ([map-visuals.md](map-visuals.md) §8), and not the Hollow's
open crescent: its skin is closed everywhere and its one concavity is a dimple 6 cm
deep, so no view of it shows a bell's crescent.

The skin is one `shaft` stood on end, nine sixteen-cornered rings, the corners 22.5°
apart from 11.25° round from +x toward +z, so it is sixteen flat gores from pole to pole
with the middle of one on every 22.5°. It is two half-ellipsoids on one girdle, the
blunt half up. From the mouth: a flat under the egg at y 0.02, 0.40 m from the axis to
its corners; rings at y 0.36–0.37 and 0.92 m, y 0.97–0.98 and 1.35–1.36 m and y
1.70–1.71 and 1.63–1.64 m; the girdle at y 2.86–2.88 and 1.78 m to its corners, 1.75 m
to a gore's middle, the widest ring and 0.57 of the way up; then y 3.64–3.65 and
1.66–1.67 m, y 4.34–4.35 and 1.31–1.32 m and y 4.86–4.87 and 0.71 m to the dimple's rim
at y 5.00 and 0.34 m, the top of the file, fanned in to the dimple's point on the axis at
y 4.94. The four bands under the girdle look 55–57°, 35–36°, 20–22° and 7° below the
level and the four over it 8–9°, 26–28°, 48–49° and 68–70° above it, so there is one
girdle and nothing flares. Every corner but the girdle's is pushed by up to 0.4 % of its
radius, 7 mm at the most, and every corner but the mouth's rim lifted by up to 4–8 mm,
and no more: the runtime merges these facets' corners and draws the skin with one normal
a vertex, and the file keeps its facets flat as every prop's are. The girdle's corners
are not pushed, so the plan's box is the girdle's own, 3.500 m along x and across z, and
the axis stands on the origin. It is wound by its rings' order, since the dimple's fan
turns down and toward the axis, and held to a closed skin facing out. The flat under it
is a fan of sixteen equal triangles from its own middle on the axis, and not a cap fanned
from one corner, so the one normal a vertex the runtime takes comes out alike on every
corner of the mouth's rim. 288 triangles, and 32.0 m³.

The eight comb rows are `comb_01`..`_08` in `stone_dark`, eight nodes, each a ladder of
twelve plates down the middle of every other gore. They stand on bearings 202.5°, 247.5°,
292.5°, 337.5°, 22.5°, 67.5°, 112.5° and 157.5° from +x toward +z, 45° apart to the
hundredth of a degree, in one continuous round, `_01`–`_04` on port (−z) and `_05`–`_08`
on starboard. A row runs from y 4.953–4.957, 5 cm under the top of the file, down to y
1.067–1.075, 0.79 of the way down the skin, and the last fifth of the egg is bare. A
plate is a low four-sided pyramid on a rectangle lying across its gore, its rim sunk
under the skin and its apex proud of it, open underneath as a fish's eye is. At the
girdle the rectangle is 0.64 m across and 0.20 m down the row, sunk 2.5 cm, with its apex
4.5 cm proud, so what shows is a rung 0.41 m across and 0.13 m long. A plate is as wide
as its gore allows, and the rest of it shrinks toward the pole, where the rows close on
each other; a row's last three plates are 0.86, 0.72 and 0.58 of their gore's share, so
it dies away toward the mouth; and each is drawn ±6 % across and along from the script's
seeded stream. In the file the rectangles are 0.18–0.66 m across and 0.12–0.21 m along,
and the apexes stand 2.6–4.7 cm proud of the skin by its own triangles. The plates are
0.387–0.395 m apart along a row, 1, 2, 2, 2, 3 and 2 of them on the six bands from the
dimple's rim down: the rings were placed for that pitch, so no plate lies across a ring
and each stands on one flat of the skin. A row's crest runs from 0.53 m out at y 4.96
through 1.77 m at y 2.66–3.06 to 1.44 m at y 1.14, and neighbouring rows come no nearer
than 0.165 m, at their heads. Every plate is its own mirror about its row's meridian
plane, so the centroid of a row's vertices at every height lies in that plane, which is
where the runtime reads the row's line. A plate is twelve vertices, and a row's plates
are written from its head down. 48 triangles a row, 384 in all.

The mouth is `mouth`, a lozenge of two triangles in `stone_dark`, 0.56 m along x and
0.15 m across, facing down and lying 2 cm proud of the flat under the egg: a slot, a band
and no opening. It is the lowest part of the file, on y = 0, and its ends point down two
plain gores, with a row 22.5° either side. A comb jelly has no bow: the still pose is the
hang, and a slow turn about the axis reads as drift, since the gores repeat every 45° and
only the mouth's slot, the pushes and the plates' drawn sizes tell one eighth of a turn
from the next.

The script asserts the contract the runtime reads. The parts are `body`, the eight rows
and `mouth`, in that order and nothing else, the skin in `fish_flank` and the rest in
`stone_dark`; there is no `photophore_NN` node and no emissive. The skin is closed and
faces out, the axis stands within a millimetre of the origin, and the lowest vertex is
the mouth's, on y = 0. The rings widen from the mouth's rim to one girdle and narrow from
it, every facet under the girdle looks below the level and every facet over it above,
the skin is at least 1.35 times as tall as it is wide, and the dimple's point stands no
more than 10 cm under its rim. Every plate's rim is inside the closed skin and its apex
2 cm or more proud of it. Each row is 48 triangles, bears within a degree of its 45°
step, four a side, starts within 0.3 m of the top and ends 0.77 to 0.83 of the way down;
the centroid of its vertices at every height lies within a millimetre of its meridian
plane; no row stands within 5 cm of its neighbour; and no row's box stands past the
skin's. Nothing hangs under the skin but the mouth's 2 cm.

`fish_flank` on the skin, `stone_dark` on the comb rows and the mouth; 674 triangles;
5.00 m tall (5.0037) at its 3.5 m, 3.500 m along x and across z, which is the skin's own
box; no vertex stands more than 1.784 m from the origin, so turned to any heading the
body keeps inside a circle 3.57 m across; the skin's mid-height, half way from its lowest
vertex to its highest, is y 2.512. The sweep lists the eight rows against the skin and
nothing else. Intake takes `--footprint-m 3.5 --max-tris 700` for this row, under its
default of 800, and no `--world-light`. Authored in
`tools/hull-models/props/comb-jelly.mjs`.

`env-wreck-hauler`, `env-dead-pipeline` and `env-mining-rig` are the three dead works
(#2371), under the dead-works variant above and nothing else; `env-chitin-growth` and
`env-crystal-shrine` are the two leavings the same issue adds under ENV STYLE itself.
All five are authored as formulas with no export behind them, as the dome shard and the
nodule bed are, from one small vocabulary in `seabed.mjs` ("The dead works and the two
leavings"): a member is a `girder`, a round a `pipe`, a plate a `hexa`, a web frame a
`hoop`, silt a `drift`, and a buried part is built whole and cut at the floor (`sunk`),
since the runtime seats a prop by its lowest vertex. They add no token. The three works
wear `structure_rib` under `silt_drift`, the arch study's rib and sediment
([style-neon-noir.md](style-neon-noir.md) "The props"); the growth `carapace` over
`stone_dark`; the shrine `abyss_stone` under `violet_seam`. Each row's Height is its
file's to the metre.

`env-wreck-hauler` is a Surface Age ore hauler with her back broken: industry that
stopped, wherever it stopped. A surface ship and no submarine, 88 m as she was drawn, a
box of a hull 15 m in beam, and 0.911 of that in the file, where her two pieces
together span the 80 m. Two unequal sections lie apart on two headings. The after
third sits upright, listing to port and down by the stern, its break a dark mouth into
the hold, with a two-tier deckhouse under one sloped roof, the stump of a funnel, a
hatch coaming and one cover askew. The forward half lies on her starboard side with her
deck to the file's +z, built as frames and then plate: eight web frames, two holds open
where their hatches were, and four bays of her uppermost side gone, so the frames and
two stringers show through from above. Three plates and two lengths of frame lie on the
floor between them. Silt is drifted along the +z side of both sections, each drift
turned to its section's heading, in the break, and heaped under the stem, and thirteen
crusts of growth sit on her upper edges, in the silt's own token since the cap is two
materials. No propeller, rudder, lamp or marking.
`structure_rib` on the ship, `silt_drift` on the silt and the growth; 1,398 triangles;
14 m tall (13.65) by 80 by 37.1 m. Intake takes `--footprint-m 80 --max-tris 2400` for
this row, over its default of 800, and no `--world-light`. Authored in
`tools/hull-models/props/wreck-hauler.mjs`.

`env-dead-pipeline` is one run of large pipe on its saddles, parted. An eight-sided
pipe 4.2 m across, in three lengths along the file's x. The first stands 22.6 m on two
saddles with an open mouth at each end. The second has dropped: one end is off the
joint and down on the floor beside the line, the other still carried, and the saddle
that held the dropped end lies on its side. The third runs from the joint down into the
floor, and its two saddles went down with it, the further one to its cheeks. Four
flanges, five drifts of silt, one of them closed over the sunk end. The file begins on
a standing open mouth and ends under silt, so two laid end to end at a small angle read
as one line that broke. No valve wheel, lamp or marking. `structure_rib` on the pipe,
flanges and saddles, `silt_drift` on the silt; 660 triangles; 6 m tall (5.88) by 70 by
17.2 m. Intake takes `--footprint-m 70 --max-tris 1000` for this row, and no
`--world-light`. Authored in `tools/hull-models/props/dead-pipeline.mjs`.

`env-mining-rig` is an abandoned drill rig, and the one tall thing of the three. A deck
20 m square on four legs has turned 10° about the line through two of its feet. One leg
is punched through the floor: the deck's corner over it is torn off and lies at its
foot, the leg stands up through the gap, and three slabs of floor are thrown up against
it. The leg opposite ends in its pad, clear of the floor. On the deck a winch house
under one sloped roof, a mud tank and the stub of a crane's pedestal. Over it a lattice
derrick of four posts, girts and three-sided diagonals, canted a further 6° on its own
base, six of its diagonals gone, under a crown block with a drill string parted over
the deck. Under it a spoil heap with two lower lobes, which is what makes the
footprint. It carries no navy's palette, grammar or markings, whoever built it, and no
lamp, mast or housing for one. `structure_rib` on the rig, `silt_drift` on the spoil;
900 triangles; 44 m tall (44.46) by 34.8 by 36 m. Intake takes `--footprint-m 36
--max-tris 2000` for this row, and no `--world-light`. Authored in
`tools/hull-models/props/mining-rig.mjs`.

`env-chitin-growth` is living armour that kept growing after nobody needed it. A
seven-sided stock leans 15° off plumb and ends on a flat; up it, in one helix of three
turns, stand nineteen plates. A plate is the Directorate's own
([factions.md](factions.md), "plates that lap ... its after corners drawn out to
points"): a smooth shell arched across, with no rib and no scalloped rim, its two outer
corners drawn out past the rim to points, each lapping the one before, but for the two
that follow a bare place. What
went wild is everything round the plate: every plate's length, bearing, pitch and roll
is drawn from the script's seeded stream, three plates are 1.45 times their place's
length, two places are bare, and no two plates are one size or one bearing. One shed
plate lies face up on the floor, and three knuckles of the stock's stone sit at its
foot. It is no structure of theirs: no pale lip, no biolight, no limb, nothing
regimented. It is not an animal of [bestiary.md](bestiary.md) §4 either: it is rooted,
it has no head, limb, jaw, eye or tail, its plates are broader than they are long, and
the whorl is wider than it is tall and ends on a flat stock, so nothing is coiled or
raised to strike. `carapace` on the plates, `stone_dark` on the stock and knuckles; 663
triangles; 16 m tall (16.24) by 21.5 by 22 m. Intake takes `--footprint-m 22 --max-tris
900` for this row, and no `--world-light`. Authored in
`tools/hull-models/props/chitin-growth.mjs`.

`env-crystal-shrine` is a Knights' shrine that nobody tends any more, placed by hands
and not grown. A plinth of two eight-sided courses with two steps up one side carries
one cut crystal on its axis: a six-sided prism stood plumb under a six-faced point,
every ring level and regular. Round it are seven places, evenly spaced, a footing slab
squared to the ring at each. Five dressed five-sided shards still stand, each leaning
13° in toward the crystal with its head cut on a slant that faces it. The fifth is a
stump, and its length lies along the ring toward the sixth; the seventh stands to half
its height, and its head lies in toward the crystal with its end up on the plinth.
Nothing that stands is pushed or scattered: the spacing and the lean are exact, and
only the heights differ, by a set list. That is what tells it from
`env-resonance-crystal`, a cluster of tilted shards on a mound, and from
`env-resonance-pylon`, one ridged shaft on a mound. It alone of the five carries light:
`crystal-seam`, the resonance crystal's `violet_seam` to the digit, as three beads down
every other arris of the centre crystal from over its belt to near its apex, and
nowhere else, which the script asserts. `abyss_stone` on the stone and crystal,
`violet_seam` on the seams; 470 triangles; 18 m tall (18.41) by 24 by 23.5 m. Intake
takes `--footprint-m 24 --max-tris 1100 --world-light crystal` for this row. Authored
in `tools/hull-models/props/crystal-shrine.mjs`.

Shape cues, so the prompts land in each biome's materials brief
([environments.md](environments.md)): vent props are basalt and magma glass, cracked
and heat-scorched; kelp props are the forty-metre columns of
[world-map.md](world-map.md)'s terraces, with `env-coral-tower` as living coral stone;
trench props are blackened, pressure-eroded, knife-edged; resonance props are faceted
crystal and the toppled remains of older instruments; ruin props carry the geometric
patterns of [art-direction.md](art-direction.md)'s "Environmental Shapes" — right
angles, terraces, a civilisation's worth of coral growth over them. Crags are the
jagged-rock vocabulary for mesa edges anywhere on the map. The nodule bed is the ore
itself ([economy.md](economy.md) §2's polymetallic nodules, the bulk resource every navy
mines): a low drift of silt with a scatter of dark, matte, fist-to-boulder lumps — 0.36 to
1.23 m across — half-sunk in it, denser at the crown and thinning to loose lumps on the
floor at the edge. It stands in any biome, several to a field, so one bed is a piece of a
field and never the whole; it must read from the 55° camera as "there is ore here", quieter
than any vessel and never as a structure or a contact. `stone_dark` on the lumps,
`silt_drift` on the drift — the paler of the two, so the ore reads dark on it — and
`ore-trace` as a glint facet on six of the largest lumps, never on the drift.

`flora-biolight` is licensed for the Kelp Forest *and* the Coral Ruins
([style-neon-noir.md](style-neon-noir.md) "World light", [map-visuals.md](map-visuals.md)
"World light" column, [habitats-art-brief.md](habitats-art-brief.md) Sorrowgate's
"Light"), and `env-coral-growth` carries it as the kelp cluster does, by the owner's call
on #1532: dim points on its branches only — three tetrahedral tips at the heads of its three tallest branches, the
kelp's `biolight` material to the digit — and nothing on its masonry, lobes or plates
(#1532). At High it carries the same light at a wall's foot, out on Open Water as well
([art-direction.md](art-direction.md#environmental-shapes), #2368). It is one of two props with three materials: the export's two stones under the
light. The other is the nodule bed, whose `ore-trace` glint (#1555) is a seam over one
ridge on six of its largest drift lumps: two triangles across the lump's two most
upward-facing adjacent facets, each inset within its own facet's outline, 2 cm proud —
`stone_dark`, `silt_drift` and `ore_trace` — and nothing on the drift or the loose floor
lumps. The two-material
rule below stands for everything else, and intake takes `--max-materials 3` for these
two rows only.

Naming is `env-<biome-word>-<thing>.glb`, flat in `docs/concept-art/models/` beside the
roster. Props ship as meshes, not baked maps, so the sprite-density contract
(4 / 1.5 px/m) does not apply to them — the triangle column above is their density
contract.

Every row of this table but the nodule bed's, the kelp stand's, the eight microfauna's and #2371's five was filled by a Claude Design model from
the Block 4 batch; the deterministic generator that stood in for the batch was retired
when the last row landed ([graphics-standards.md](graphics-standards.md), "The
environment branch"). Each file is now written by a script under
`tools/hull-models/props/` (#869) that ports that model part for part — or, for the
dome shard, replaces it (#883), and for the nodule bed, the kelp stand and the eight
microfauna and #2371's five authors it from a formula with no export behind it (#1555, #1712,
the microfauna's #1711, #1777, #1837, #1867 and #1858, and #2371) — composed from `tools/hull-models/seabed.mjs`, and
held at the row's footprint. A model generated from the prompts above replaces its row through that
script: port the export into it, run it, run intake with the row's footprint, cap and
light, commit the GLB with the script, and update the registry row's triangle count from
the intake report. The environment registry, the placement rules and the kelp sway read
the file, not its author.

Two things the first batch taught about Claude Design's export, both mechanical and
both fixed by intake's `prep-env-glb.mjs` rather than by re-prompting: it hands back one
material per named part (a holdfast and its stalks arrive as two, which is the whole
cap), and it puts UVs on some parts and not others, which stops the runtime merging a
material's parts into one draw. Ask for untextured flat colours and a single material
for everything that is not the licensed light, and expect to merge anyway.

A third, from the luminance retune that followed the batch: the runtime owns a prop's
*value*. `environmentModels.ts` normalises every prop so its brightest material sits at
`ENV_LUMINANCE_CEILING` and its other materials keep their ratio to it, so the "dark,
low-luminance" line in ENV STYLE is a hue-and-saturation brief, not a brightness
target — an export at any brightness lands in the same register. What survives from the
export is the ratio between its materials (stone under coral growth, basalt under an
ember mouth) and the emissive, which is licensed at intake and passes through untouched.
Every base colour a prop carries is a token in [style-neon-noir.md](style-neon-noir.md)
"The props", which is also where a new one is added first.

## Block 4b — PUBLIC LANDMARKS (authored, no faction, no SIG)

A public landmark is the one environment model a map places by name
([graphics-standards.md](graphics-standards.md#1-model-backed-or-deliberately-procedural--no-third-path)
gate 1). It is built, not grown, so ENV STYLE's "nothing manufactured" does not fit it and
LANDMARK STYLE replaces it. The rest of Block 4 holds: no faction, no SIG, light only from a
licensed world-light family, and the same intake door. There is one row, Sorrowgate's
transit arch, for the arch study ([sorrowgate-arch-study.md](sorrowgate-arch-study.md)). It
was commissioned when the owner approved this block by name on 27 October (§10 there).

```text
LANDMARK STYLE (use for every public landmark — "Echoes of the Abyss"
civic ruins): Deep-sea civic architecture of the Surface Age, a single 3D
model on a near-black abyssal background (#03080E). Built, not grown:
dressed stone in deliberate courses, a structural frame showing where the
cladding has fallen away, the fittings of a transit line that no longer
runs. Two centuries underwater: fractures interrupt the joints, and silt
lies in every sheltered recess and against every foundation. No faction
markings, no machinery that works, no signage or text, no water surface.
Desaturated and dark: it is scenery and must read quieter than any
vessel. Lighting: one hard cyan rim light (#35E0FF) for the review render
only; the model carries no emissive but the lamps the prompt licenses.
Readable from a high 55-degree RTS camera as a few large masses before any
detail; low-poly with crisp facets; at most four materials.
```

| Map | Slug | Footprint | Height | Tris | Materials | Light |
| --- | --- | --- | --- | --- | --- | --- |
| Sorrowgate | `env-ruin-transit-arch` | 570 m | 328.95 m: 298.95 m above its origin, 30 m of foundations below | ≤ 12,000 a state | `stone_dark`, `structure_rib`, `silt_drift`, `civic_lamp` | `civic-lamp`, four lamps, intact state only |

The footprint is the span along X, the larger axis, held as every prop's is. Unlike a
scattered prop the landmark stands at its anchor's yaw and at scale 1. Its origin, not its
box's base, stands at its anchor cell's floor in the map's literal, 1,600 m, never on the
received ground, so the 10:40 wall cannot lift it. Its plan, heights and clearances are the
study's §6, and the prompt transcribes them.

```text
LANDMARK — env-ruin-transit-arch (Sorrowgate, the transit arch): one
landmark in two states sharing one origin, the seabed floor at its anchor.
X runs east along the span, Y is up, and +Z faces south toward the court.

INTACT: one tall gothic arch 570 m wide on two piers, each 100 m wide
and 160 m deep, with a clear opening of 370 m between them. A pier is a
plinth, three drums stepping back and a capital 110 m up. The arch is a
ring, not a wall with a pointed hole: 27 m through and 107 m deep, its
outer line following its inner one to a point of its own. It springs
30 m up from an impost course on each pier's inner side. Each side of
the soffit is one arc of 301 m radius struck from 113 m past the
centreline and 39 m under the springing line, so it leaves its impost
leaning 7.4 degrees toward the opening and rises all the way, with no
level run and no dip, to a point 270 m up on the centreline, 240 m over
the springing, where the two sides cross at about 136 degrees, not a
tangent. From the floor up to the springing the opening is 370 m clear.
The top is the ring's own point, 299 m up: no deck. Over each
capital three steps of masonry climb against the ring, to 146, 180 and
210 m, each set back from the one below as the drums are, and above them
the ring goes on alone. The steps are worn and partly broken, no two
alike and on no one bearing: a corner sheared off on a rake, an arris
chipped along part of its length, a course gone from a riser, a step's
outer end fallen to a ragged stump. Eight fallen blocks lie on the
ledges under the breaks, none in the opening, none on a capital's south
edge and none hanging; the ring and the opening's edge stay whole. The
ring's two faces stand proud of the steps,
and the piers' south faces stand 20 m and more proud of the ring. Where
the ring passes into a pier it is inside the pier. Integral foundations
reach 30 m below the origin, stepped and silted. All of it is heavy
masonry in dressed courses (stone_dark). The ring's inner 11 m keeps its
facing along the whole opening, so the opening's edge is one clean
pointed line. The cladding has fallen from two stretches of the ring's
outer face, a long one on the east haunch and a short one higher on the
west, from the first step over the east capital and from a recess in
each pier. There a rank of exposed upright ribs and the frame behind them
(structure_rib) shows. On the east the ribs stand on one 11 m grid from
pier to ring; on the west the ring's are on the same grid and the pier's
keep a 10 m pitch of their own. The ribs are the construction, not a
second decorative frame. On the capitals, 110 m up,
the broken fittings of a transit line run along the south face: a rail
bed, brackets, a torn catenary. Up to six fittings hang on cables, from
the rail and from the soffit at the haunches, each ending at least 60 m
above the origin and none in the middle of the opening. Silt
(silt_drift) lies in the recesses, along the ledges and banked
against the foundations, never spread evenly. Four small lamps on the
south face, two on each pier, 20 to 40 m up and at least 40 m apart:
warm tallow glass (civic_lamp, emissive #B8875A, dim) in plain housings.
No tracery and no mouldings. Nothing stands between the piers below the
soffit.

RUINED: the arch has fallen into rock that now fills the span's row. The
rock is the terrain's, not the model's, and it swallows the piers whole:
its south face rises from about Z +125 m at its foot to Z +62 m at its
top, and stands at about Z +117 m where it is 60 m up. Model nothing
north of Z +115 m. Against the face, broken pier mass, fallen courses and
a rib or two heap no higher than 60 m. South of Z +125 m they spread in a
skirt, nowhere higher than 15 m and nowhere south of Z +150 m. No
lintel, no soffit and no framed void survives. No lamps.

Desaturated, dark and still; quieter than any vessel.
```

The runtime reads the model by these part names, so no code names Sorrowgate:

- `state_intact` and `state_ruined`: two root groups on the shared origin.
- `lamp_0` … `lamp_3` in `state_intact`: one connected glass part each, and each lamp's
  pool is centred on its part.
- `hang_0` … `hang_5` in `state_intact`: each pivots at its top, and its sway weight grows
  with the distance below the pivot, as the kelp's grows with height.
- `sift_0` … `sift_7` in `state_intact` and `sift_r0` … `sift_r3` in `state_ruined`: empty
  nodes where silt falls from.
- `fall_0` … `fall_11` in `state_ruined`: the debris that comes down the wall's face in the
  collapse. Each rests where the model puts it, and the script records how far above its
  rest each piece starts.

The arch is built rather than generated. `tools/hull-models/props/ruin-transit-arch.mjs`,
composed from `seabed.mjs`, writes `docs/concept-art/models/env-ruin-transit-arch.glb`, and
`npm run check:models` holds the two together. Intake runs `--category env` at
`--footprint-m 570` and `--max-materials 4`. Today intake's env light check and the
registry's `worldLight` take only the four prop families. The commission adds a civic family
to both, admitted for this slug alone. The hull-reviewer reviews the shape, as it reviews
every new one.

## Consistency checklist (before accepting a model)

For units and structures:

- Faction readable from silhouette alone, at RTS camera distance, drawn as a flat black
  plan? Inside its navy's bands in [factions.md](factions.md#silhouette-law)?
- Glow intensity matches the unit's SIG band, in the faction accent colour?
- Background near-black, single hard cyan rim light, no water surface?
- Would it still read as a black shape against black water when running silent?

For environment props (Block 4):

- Silhouette readable at RTS camera distance, from the 55° pitch — does the height
  column actually show?
- Darker and quieter than any vessel — desaturated, no manufactured surfaces but on the
  dead-works variant's three (`env-wreck-hauler`, `env-dead-pipeline`, `env-mining-rig`),
  and on those nothing that reads as live or owned — nothing that could be mistaken for
  a structure or a contact?
- Emissive only where the table licenses a world-light family, and dim within it?
- At most two materials (three on `env-coral-growth` and `env-nodule-bed` alone, two
  stones under the licensed light), inside the row's triangle budget?

For public landmarks (Block 4b):

- Do the opening and both piers read from the 55° pitch before any surface detail?
- Does the ruined state keep no lintel, soffit or framed void?
- Four lamps on the intact south face and none on the ruined, dim within `civic-lamp`?
- Inside the study's §6 plan and heights, foundations included, with at most four
  materials and 12,000 triangles a state?

## Related

- [art-direction.md](art-direction.md) — silhouette law, rendering target, Asymmetric Fidelity Law
- [graphics-standards.md](graphics-standards.md) — the shipping gates a generated model must clear
- [factions.md](factions.md) — full faction visual identity sheets these blocks quote
- [style-neon-noir.md](style-neon-noir.md) — glow rules and palette tokens
- [units.md](units.md) — the roster and the SIG/PR numbers cited here
- [glossary.md](glossary.md) — SIG, PF, HYD, PR definitions
- [models-plan.md](models-plan.md) — how the blocks below that have no model yet become scripts (#540, Phase 4)

### The mid-tier — two guns that read SIG

The two hulls of [units.md](units.md) "The mid-tier" (wave 7 of
[roster-plan.md](roster-plan.md), #531): the step between the line hull and the rung's, for
the two navies that had been naming a common Cruiser for it and never building one. What
these silhouettes have to say at RTS distance is **what the hull listens with**, because for
the first time in the roster the gun is aimed by hearing rather than by range — the Derrick
picks the loudest thing in its reach and the Responsory is paid by how loud that thing is. So
both carry a visible listening organ that no other gun hull has, and it is the biggest thing
on each: on the Derrick a frame of plated girders, industrial, standing out to both beams as
the widest part of the hull; on the Responsory a pair of resonator shoulders let into the Order's own cone,
breaking a Clarion's clean spine exactly where a Clarion has nothing. The lighting clauses
are what the numbers give, as ever. The Derrick's is a pair — under the Klaxon's line at rest
and over it under way — which is the one Consortium hull whose brightness is a decision
rather than a constant, and the opposite of the Caisson's single band. The Responsory's is
the Order's: dark at rest but not black, the cone lit and the flanks not, and the discharge
is the energy class's +10 rather than a kinetic flash, so it pulses rather than flares.

**These two were built rather than generated, and that is now the path rather than the
exception** (rule 3, "Built"). The approved models in
`docs/concept-art/models/` are all `THREE.GLTFExporter` output — three.js scenes of primitives,
not sculpts — so the Derrick and the Responsory were authored as such, from the prompts below,
and went through the same door as every other export: both cleared `hull-intake` with no
warnings, metre-true, and calibrated onto gate 3's curve with headroom — the Derrick at E 28.3
on its idle 58, the Responsory at E 3.1 on its compass 27. The one thing the bake taught that
the prompts did not say: the maps are top-down, so a louvre flat on a hull's side has no plan
area and a lit feature has to face *up* to count — the Derrick's light is on its crown
floods, its frame's side girders, its two cradle lamps, its stack throat, its casing's roof
gratings and, since #893, the louvres of a raked hood down each side of its machinery
casing, stepped so that every blade shows from above, and four ports boxed out of its
sail's walls under and past the cap; the Responsory's rides the top of its horn. #2030
redrew the Derrick as a submarine: until then its floods stood on a weather deck, and the
hoods and the ports hung under the eaves of a house on it. On 9 December 2026 the owner
accepted that its two windows are a grey slot at the chart's floor, the drum rank down the
middle of each (#2030): the drums stay in the windows, the frame standing off each beam is
what tells the hull there. A Directorate waist does not read at that size either, and
whether one must is still open ([factions.md](factions.md), "The test", #2051). The block says where the water does
read, and the script's header gives the scales, as
`docs/screenshots/issue-2030/derrick-window.mjs` measures them.

```text
UNIT — Derrick (pair with Consortium): the gun that aims by ear, 120 m —
a mid-tier gun hull that shoots the loudest thing it can hear rather than
the nearest, under the Klaxon's line at rest and over it the moment the
drive turns (SIG 58 idle, 66 cruise, +30 firing; one heavy shell, 105 at
700 m on a 3.0 s cycle; 1,050 hull; 50 m/s; PR 2; 330 nodules). A pier
under construction, made to swim: one blunt riveted box pressure hull, its
chines chamfered, a squared bow with a rubbing strake across it, parallel
flanks, a square stern over two shrouded screws. Standing off both beams
amidships and the widest thing on the hull, the derrick itself — an open
riveted frame a third of the hull's length: two box girders laid across the
crown and carried out over the water a third of the beam each side, a side
girder joining their ends, and four legs down from its corners, each footed
back to the hull's flank and braced in X under the girders. Inside the
frame on each side, between the hull and the side girder, a window of open
water, and slung in it from a cradle rail the listening array: a rank of
four bare hydrophone drums hanging on cables in each window, eight in all,
no fairing, no shroud, hung at two lengths by turns. That frame is the
hull's argument and must read at distance as the biggest thing on it: at
the chart's floor the hull is told by the frame standing off each beam, and
a window is a grey slot there with the rank down its middle. The water
inside it reads as water closer in, in a lane each side of the cradle rail
between the drums, and from the conn camera through the window on the far
beam, the near one looking onto the hull's own shoulder and flank. The
single gun forward of the frame in an open barbette on the crown, short and
thick, no shield, the plating scuffed bare in a ring around it. Behind the
frame the plant: a riveted machinery casing narrower than the hull, a raked
louvred hood down each side and one stack, the sail standing out of its
forward end; a pile hammer stowed vertical against the port after leg, head
down. No baffle, no cowl, no cone: this navy does not hide and does not
point. Sustained glow at rest — six floods on the crown, work floods along
the frame's side girders, the casing's roof gratings and the louvres of its
two hoods, the stack lit at the throat, four ports boxed out of the sail's
walls under and past its cap, and a hard lamp boxed on the middle of each
cradle rail; the drums dark — and burning bright on the same lamps the
moment the drive turns, because 66 is over the Klaxon's line and the loud
state is the state this hull is bought to be in.
```

```text
UNIT — Responsory (pair with Hadron): the reply, 95 m — an Order gun hull
paid by how loud its target is, half again as hard against anything over
the Klaxon's own line and ordinary against everything under it (SIG 60
idle, 78 cruise as cone figures, 35.1 over the compass; the energy class's
+10 discharge; 70 at 750 m on a 2.6 s cycle, ×1.5 above 60; 460 hull;
62 m/s; PR 2; 230 nodules). A Clarion interrupted: the same long forward
spine and the same fall away astern, the faction's shape and not this
hull's — a fine bow array, a hull that narrows to almost nothing at the
transom — broken amidships by a pair of resonator shoulders, one each side,
tuned bronze rings standing proud of the spine in a shallow cradle and
canted outward, listening across the beam where the cone hears nothing.
Each cradle is borne on the end of a short blade ground out of the flank,
a knife edge fore and aft, its root under the hull's skin as a wing's is.
The rings are the hull's argument and must read at distance as the one thing
a Clarion does not have. Its back is a ridge: a short steep flank a side
rises from the chine to a shoulder, and a wide shallow facet runs on to a
crown on the keel line. Three cut crystal stones of 5, 7 and 9 m stand along
the crown from the fin to the rings, in a channel of shadow indigo: the
Clarion's row, broken off at its middle stone. The single energy emitter
runs forward along the spine to the bow array as a slim faired barrel on a
level bed of that indigo, no muzzle, no doors. The swept wings aft and the
canards forward are ground to knife edges, with one long crystal stone
along each wing tip; a thin raked fin above and a raked keel blade below. Fine
ceramic panelling over the whole hull, seams tight, everything faired —
the Order builds nothing bare. No lattice, no stack, no louvre, no rivet.
Dark at rest but not black: the bow array holding a low standing glow and
the rings cold. Under way the array brightens along its whole length and a
thread runs the spine to the rings, which warm from the inside; the flanks
stay unlit at every posture, because what this hull spends forward it does
not spend abeam. A discharge is a pulse down the spine and out of the
array, held for a beat and gone — not a flash, and never a muzzle flare.
```
