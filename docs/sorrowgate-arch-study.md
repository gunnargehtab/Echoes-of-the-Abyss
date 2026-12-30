# Sorrowgate Arch Study — Brief and Shot Specification

## 1. Status and decision

**Shipped on 23 December 2026: every build draws the arch under the prologue's look
([#2265](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2265), §11).** Until then it was
a study behind a development flag, for
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).
It does not replace the accepted [retained-geometry slice](visual-reboot.md).
On 26 October the owner took the four decisions the first revision left open (§5) and asked
for the documents authoring needs first: the dimensioned fit (§6), the placement contract
(§7), the light and motion licence (§8) and the asset block in
[asset-prompts-3d.md](asset-prompts-3d.md#block-4b--public-landmarks-authored-no-faction-no-sig).
This revision writes them. On 27 October the owner approved the asset block by name, which
commissions the arch model inside §6's fit (§10). On 28 October, with the model authored, the
owner loosened the ruined skirt's ceiling from 5 m to 15 m (§6). The study has since been
built behind its flag (#1669). On 29 October the owner approved its normal-view refinement
target and a new round cap (§11). On 30 October, with its first round measured, the owner
restated the court bounce's bound in display terms, and after its second round set the
bounce's gain and amended two of the opening's criteria (§11). On 17 December, on the named
GPU's frames, the owner accepted the arch as round 9 leaned it, with no further round (§11),
and on 23 December shipped it.

On 26 October the owner selected **monumental civic infrastructure: heavy masonry,
exposed structural ribs and damaged transit fittings**, with four priorities: layered
water and convincing scale, purposeful surface lighting, tactile construction, and
restrained signs of habitation and activity. The
[scope record](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637#issuecomment-6423260670)
also retains the owner's instruction: no code yet.

The proposed study is **one arch and its immediate setting, around the existing escort
flight**. The emotional target is a vast place built for permanence, still serving a
small human purpose, above water nobody in the flight can safely follow down.
The flight is the first read, the arch the second, and the depth beyond the third.
The service lock must remain an understandable way out.

### Alternatives

| Option | What it buys and costs | Status |
| --- | --- | --- |
| Refine the generated stone-arch boards | A recognisable layout, but their thin structure and nearly uniform dark surfaces are not the desired finish | Not selected as the finish |
| Replace the court with an industrial gate | Strong engineering cues, but it risks making neutral Surface Age civic works look like a navy's installation | Not selected |
| Monumental civic infrastructure, tested in one live scene | Combines the designed civic place in [habitats.md §4](habitats.md#4-sorrowgate--the-city-nobody-lives-in) with visible construction; requires an approved landmark asset and placement contract | **Selected as the study direction**; §6–§8 are its contract |

## 2. What the references mean

The [earlier artwork](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637#issuecomment-6411025740)
is an inspiration reference for material separation, purposeful highlights, overlapping
depth planes and convincing scale. Transfer those qualities, not its fleet, creatures,
large luminous ring, particle density or camera. Its cinematic view is not a live-frame
performance claim or a licence for extra light sources.

The [three later directions](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637#issuecomment-6411069938)
were described by the owner as lifeless. The subsequent elevated and low-angle arch
boards reviewed in the session are layout studies, not an approved finish. Their cyan
court lamps, exaggerated height, tiled expanse and repeated coral clusters do not become
requirements because they were drawn. Their HUD is not an authority for today's client.

The old *in-game* reference is the
[tutorial opening](screenshots/issue-979/final/03-opening.png), with its
[close](screenshots/issue-979/final/04-escorts.png),
[low](screenshots/issue-979/final/05-court.png) and
[survey](screenshots/issue-979/final/06-survey.png) companions. These are historical
evidence, not a current before set. The
[25 October capture record](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637#issuecomment-6402617373)
names a later baseline at `5b39a0a5`; its local images were not visually reviewed.
The future study must capture a fresh before set at its actual base commit.

### Current implementation audit

Audited at `9688b5f393ff40683424eb635e358f3a8a0a1e01` and re-checked at
`293221930f2ecdd7950c011ec69052fe08371179` for this revision. These are starting facts,
not claims that the proposed study exists.

| Subject | Existing implementation | Consequence for the study |
| --- | --- | --- |
| Arch | `packages/backend/src/sim/missions/sorrowgate.ts` defines the named marker and the collapse region; `environment.ts` has ruin blocks and dome shards but no arch prop entry | A chart label and a ground change do not supply the proposed landmark model |
| Arch row | Row 8 under the marker, columns 9–11, is the Districts' 1,600 m floor; the chamber's 1,500 m begins at row 9. The court's array stands in the chamber at (2550, 2750), not on the span | The arch's foot is 100 m deeper than the flight's floor, and the array is nowhere in its plan |
| Ground | `packages/shared/src/ground.ts` owns `SORROWGATE_GROUND`; the backend map imports it | A prettier composition cannot relocate the gate, basin or lock |
| Drawn heights | `perspectiveTerrain.ts` draws depth at 0.22 world metres a metre (`DEPTH_VISUAL_M_PER_M`); hulls and props draw at true metres, hulls up to 2.3× at the survey station (`readability.ts`) | Every height in §6 is a drawn height, never a depth |
| Rock | Rock and a roof top out at 190 m depth, the Concourse's 340 m less `ROCK_RISE_ABOVE_SHALLOWEST_M`, drawn about 310 m over a 1,600 m floor: the lock's roof from tick 0, the whole span row from 10:40 | After the collapse the wall covers anything still standing in row 8 |
| Own force | `rosterModels.ts` resolves `light-scout-pelagia.glb` and `harvester-pelagia.glb`; there is no `cantor-pelagia.glb` | Retain six hull models and the array's sanctioned sprite fallback |
| Surfaces and light | `tutorialLook.ts` selects the mission surface profile; `PerspectiveView.ts` uses the shared model rig, ACES and `modelLighting.ts`'s public-water environment | Improve through the actual pipeline, not an unrelated beauty renderer |
| Dressing | `environment.ts` places registry props deterministically from public ground and published resource fields; `environmentLayer.ts` instances them. The prologue's look stands 186 props and 49,244 triangles before 10:40, 198 and 50,356 after | A fixed civic landmark is a placement decision, not an excuse for a one-off scene object; the 120,000-triangle reservation has room for one |

## 3. The proposed visual target

### Construction and material

The arch must have depth through its opening, substantial supports and a readable
structural relationship to the fallen dome. Exposed ribs belong to that construction;
they are not a second decorative frame. Missing cladding exposes a different substrate.
Fractures interrupt otherwise deliberate joints. Sediment accumulates in sheltered
recesses and at foundations rather than coating every face with the same noise.

At gameplay distance, the opening and the two supporting masses must read before fine
surface detail. At close distance, the masonry, exposed structure and existing Pelagia
laminate must respond differently to light. Keep the escorts' grown, asymmetric
silhouettes; do not turn them into the industrial vessel in the inspiration image.
Construction detail is not a new hull outline, faction palette or emissive seam.

The impression of scale comes from known hulls against thick construction and from the
public ground's vertical section. §6 is the dimensioned fit, written against the actual
cells: 150 m drawn, the concept's low end, until 2 December, and at most 300 m since (§11). The 350 m chart ring is an objective radius,
not a model footprint.

### Light and water

**Quiet is low emission, not a requirement to erase surface form.** Readability comes
first from geometry, normals, roughness and the existing model-lighting path. Four lamps
on the arch's south face now light its own stone (§8): small pools that explain the
masonry's curvature and fracture. They must not turn the arch into a beacon or the
flight into luminous outlines, and their light reaches nothing but the arch. No global
exposure lift, new bloom, sunlight, god rays, coloured water or scene light is licensed
by this brief. §11 adds a bounded court bounce on the arch's own materials.

Retain the depth-graded water and acoustic veil from
[art-direction.md](art-direction.md#reading-the-water), with §11's distance grade. Layered depth means a near
support, the flight and arch, then public distant forms receding into water. It does
not mean hiding navigable chart information behind a black curtain. The Commit still
has its authored floor; darkness must not imply an invented bottomless opening.

### A place in use, not a busy city

Transit fittings and selective wear explain the former use. The actual flight and
tenders explain the present use, and the four lamps say the court still keeps a station.
This is still the city nobody settles: no new civilian traffic, fish schools, gameplay
fauna, swaying stone or machinery animation. Only the arch moves, in four bounded ways:
silt sifting down, hung fittings swaying, lamps guttering, and the collapse seen as it
arrives (§8). The scatter stays still, and sinking marine snow, camera parallax and a
player-ordered escort movement still supply most of the motion. Reduced motion holds
all four and keeps the same information readable.

### Bounded asset and surface sheet

| Subject | Proposed treatment | Boundary |
| --- | --- | --- |
| Civic arch | `env-ruin-transit-arch`: one landmark assembly, intact and ruined states on one origin; integral foundations, ribs and damaged transit fittings; four lamps and up to six hung fittings on the intact state | Commissioned by name on 27 October (§10); no separate rail network, surrounding city kit or second landmark |
| Immediate ground | Existing court edge, public drop and retained ruin/coral kit; the scatter stands nothing on open ground inside the arch's plan | No repainted gameplay cells, enlarged existing props, new scatterer or density increase |
| Four escorts | Retain `light-scout-pelagia.glb`; court-refitted PR-2, SIG 6 idle / 12 cruise | Keep geometry, canonical size, lamps and SIG curve; improve surface readability only. The arch's lamps never light them |
| Two tenders | Retain `harvester-pelagia.glb` and their mission restrictions | No mining demonstration, remodel or added work lights |
| Court array | Retain the sanctioned Cantor sprite while granted | No substitute faction model or newly commissioned array |
| Materials | `stone_dark` masonry, a new `structure_rib` substrate, `silt_drift` sediment and a new `civic_lamp` glass ([style-neon-noir.md](style-neon-noir.md#the-props-the-seabeds-furniture)); retain the existing hull laminate family | Start with the tutorial look's existing surface texture; an extra map requires a dimensions/channels/colour-space/mips/bytes/lifetime ledger before approval |

The two arch states are one bounded commission, not permission for urns, niche walls,
tables, tactile paving, lamp props or enlarged dome ribs from the concept's asset list.
The silhouette and exact modelling solution belong to the model-of-record author inside
§6's bounds, not to this brief. New geometry still needs its prompt block, script, intake
and separate hull review under [graphics-standards.md](graphics-standards.md#the-pipeline-of-record).

## 4. The game and the ground stay fixed

The player's decision remains where to place the flight's ears, then how to escort the
tenders out while keeping quiet. The cost is sound and depth, not a new scenic hazard.
Keep stats, prices, yields, AI, mission text, timing, progression, controls and outcomes.
Sonar, weapons and construction remain locked; no new economy or balance work.

Public terrain owns the architecture and the basin. The own snapshot owns hull
position, state and motion. Earned contacts own every fact about other parties.
Received public ground changes own the arch's state transition. No renderer reads
unresolved occupants, the future mission schedule or a hidden creature to dress the
scene; a local timer must not anticipate the collapse.

### Plan and section

All coordinates below are mission-local metres; north is decreasing map Y. The
perspective camera calls that horizontal axis Z. Screen-left is not a compass direction.

| Element | Authored relationship | Visual obligation |
| --- | --- | --- |
| Start | Escorts at X 2400–2700, Y 2280–2430, depth 1450 m, over the chamber's 1,500 m floor in row 9; arch marker at (2550, 2125) | Frame the flight at the south face; do not move it into the collapsing row |
| Arch span | Row 8 of the 250 m grid, Y 2000–2250, across all 20 columns | The landmark is a local part of the span, not a 5 km arch model |
| Arch row under the landmark | Row 8's columns 9–11 keep the Districts' 1,600 m floor until 10:40 | The arch's foot stands 100 m below the flight's floor; nothing is repainted to level it |
| Service lock | X 1750–2250, Y 1750–2500: columns 7–8, rows 7–9; floor 1500 m, ceiling 1300 m | Preserve the roofed route west of the flight and its passage north through row 8 |
| Chamber and Commit | Gate floor 1500 m; the southern basin begins at Y 3000 and reaches 2400 m | Show the existing descent, without adding a navigable bridge, new cliff or false shortcut |
| Exit | North through the lock to the Descent's 900 m floor, then the Upper Concourse at 340 m; thermocline at 1200 m | The ascent remains the commitment and acoustic separation; do not move the basin to make one camera prettier |

Before 10:40, the opening must not visually block traversable water. At the authored
transit the span goes solid and the two lock columns are cut back through it: see
[mission-sorrowgate.md §9](mission-sorrowgate.md#the-arch-as-ground).
The ruined state must no longer advertise the intact opening as a route north.
Preserve the existing rule that a hull caught in changed ground can leave it.
The lock is the surviving route, not a hole an artist may relocate. The rock tops out at
190 m depth across the whole row, drawn about 310 m over the arch's origin, so the new wall
covers whatever stood in it; the collapse reads at its south face (§8).

The West Approach's Thermal Vein and the Commit's Abyssal Trench keep their existing
surfaces and acoustic meaning. Only the local Coral Ruins landmark is proposed for
new geometry; no biome becomes a palette choice.

## 5. Decisions of 26 October

The owner took all four decisions the first revision asked for. The recommendation stays
on the record beside each.

| Question | Recommended | Owner's decision | Governing text |
| --- | --- | --- | --- |
| Fixed landmark placement | An authored public-landmark extension to the shared registry, written document-first | **The extension** | [graphics-standards.md](graphics-standards.md#1-model-backed-or-deliberately-procedural--no-third-path) gate 1, [maps.md](maps.md#how-a-map-is-written); §7 |
| Lighting | Retain the rig; failing that, civic lamps on the arch as points only | **Lamps that light the stone** | [style-neon-noir.md](style-neon-noir.md#the-arch-studys-licence); §8 |
| Restricted activity | Retain existing motion; failing that, the sift alone | **Sifting sediment, swaying hung fittings, the collapse sequence and lamp flicker** | [habitats-art-brief.md §5](habitats-art-brief.md#5-sorrowgate--the-city-nobody-lives-in), style-neon-noir; §8 |
| Study isolation | A development-only, mission-scoped study | **The isolated study** | §7, "Isolation" |

Two decisions went past the recommendation, so the governing documents carry licences
rather than stretched rules. Lit stone is the first exception to world light's rule 1,
"never area glow", and it is held to the arch's own surfaces. A hull lit by a world lamp
would read louder than its SIG (gate 3), and lit seabed would break the 5–10 % floor.
Motion on the ground breaks Sorrowgate's "stillest habitat". It is held to the arch, and
every motion sinks or states no bearing, because a current is a mechanic. Both held behind
the study's flag until the owner shipped the arch on 23 December (§11). Every other mission
keeps the old rules.

If the licensed light still cannot carry the result, bring paired evidence and a specific
amendment back to the owner. Do not secretly increase emission, relabel a key-art light as
surface lighting, or call an unreadable result successful. The cyan court lamps stay key
art ([habitats-art-brief.md §5](habitats-art-brief.md#5-sorrowgate--the-city-nobody-lives-in)).

## 6. Dimensioned fit

Plan figures are mission-local metres. Heights are drawn world metres above the model's
origin. The origin is pinned to the anchor cell's floor in the map literal, 1,600 m, drawn at
−352 m, in both states and every session. Neither the received ground nor the relief moves
it, so the wall that rises under the anchor at 10:40 does not lift the ruin onto its top.
The conn view draws depth at 0.22 world metres a metre and hulls and props at true metres,
so no height here is a depth. In model space +Y is up, +X east and +Z south, the flight's
side.

| Item | Value | Reason |
| --- | --- | --- |
| Anchor | (2550, 2125), yaw 0, scale 1 | The `arch` marker, over the escorts' seats; the span runs east–west along row 8 |
| Anchor cells | Row 8, columns 9–11: X 2250–3000, Y 2000–2250 | The cells whose state is the arch's (§7) |
| Intact plan | X 2265–2835, Y 2045–2205; model X ±285 m, Z ±80 m | Centred on the anchor, 15 m clear of the lock's cells at X 2250; the south face stands 75 m short of the nearest seat |
| Opening | X 2365–2735, 370 m clear | Holds the flight's 300 m spread, X 2400–2700, with 35 m to spare each side |
| Piers | Two, 100 m each, 35 % of the span | Two masses that read before detail; no screen, gate or rubble wall between them |
| Ruined plan | X 2265–2835, Y 2240–2275; model Z +115 to +150 m | What the wall leaves in view. Its drawn south face runs from Z +62.5 at its top to Z +125 at its foot, at about Z +117 where it is 60 m up, so everything north of Z +115 is inside rock. 25 m into row 9 and none into the lock's columns |

| Level | Height above the origin | What it is |
| --- | --- | --- |
| Foundations | −30 m | Under the plan the drawn ground lies between −13.2 m (Coral Ruins relief, ±60 m) and about +27 m (relief over the chamber's and the lock's blend; the authored floor is 1,538 m at (2265, 2205)), so no pier floats |
| Chamber floor | +22 m | 1,500 m, the floor the flight sits over in row 9 |
| Escorts' seats | +33 m | 1,450 m, drawn at −319 m against the origin's −352 m |
| Lamps | +20 to +40 m | Level with the flight: low over the court |
| Lock ceiling | +66 m | 1,300 m |
| Thermocline | +88 m | 1,200 m; never drawn as a line in the water, and since #1988 not on the ground |
| Hung fittings' lowest point | at least +60 m | 27 m over the seated flight |
| Springing | +25 to +45 m | The tall arch's foot, on an impost on each pier's inner side (§11, the reference of 2 December); about level with the seated flight, which sits 75 m south of the south face |
| The point | +265 to +285 m | The soffit's crown, 230 m or more over the springing |
| Top | at most +300 m | 10 m under the rock's +310 m, so the 10:40 wall still covers it. It stood at +150 m, level with the Descent's 900 m lip (+154) two rows north, until 2 December, and now stands up to 146 m over that lip |
| Lock roof, and the span after 10:40 | about +310 m | The rock top, at 190 m depth |

The wall swallows the piers: every stump at a pier's place would stand inside the drawn rock,
so the ruined state models none. It is what heaps against the face: broken pier mass and
fallen courses between Z +115 and +150, no higher than +60 m. South of Y 2250 (Z +125) nothing
rises more than 15 m over the drawn floor, which keeps the debris under the escorts' hulls at
their seats, 75 m further south at +33 m. The rule was 5 m until 28 October: with the face
sloping north as it rises, 5 m left the heap a wedge no thicker than 8 m at its top, which
read as a facing on the rock rather than fallen masonry, and the owner loosened it. No piece
spans the piers' old line or frames a void, and every debris piece comes to rest inside the
ruined plan.

At the opening station (2,600 m dolly, 1,080 px tall, 40° field of view) the arch spans
about 325 px and a scout about 34 px, both at true scale. At C (420 m) the arch overfills
the frame and a lamp pool is about 140 px across. At S (6,500 m) the arch is about 130 px,
still at true scale, while the readability scale draws the hulls at 2.3×.

The drawn opening is a picture of the row, not a gauge. Before 10:40 a hull may cross row 8
at any depth. One between the springing, at about 1,400 to 1,490 m, and the top, at about
240 m, can cross the arch's own masonry over the piers and at the crown, and one at
X 2265–2365 or 2735–2835 crosses a pier. Both are render-only interpenetrations of the kind
every prop already allows, and the study neither fades the arch nor moves a hull for them.

[mission-radicals.md](mission-radicals.md) names the chamber's southern lip at
(2625, 3000) "the arch's foot". That place is outside this plan, and the study changes
nothing in Radicals.

## 7. Placement contract

[graphics-standards.md](graphics-standards.md#1-model-backed-or-deliberately-procedural--no-third-path)
gate 1 now admits a *public landmark* ([glossary.md](glossary.md)), and
[maps.md](maps.md#how-a-map-is-written) says where one is written. For the arch the
contract reads:

| Term | The arch |
| --- | --- |
| Where it is written | A shared table of public landmarks keyed by map id, beside `SORROWGATE_GROUND` in `packages/shared/src/ground.ts` but outside it, since `MapGround` holds ground alone by its own comment. It names the slug, the anchor (2550, 2125), yaw 0, the anchor cells and the origin's floor, 1,600 m. Public map data, identical for every client and every mission on the ground. The client imports it; the backend never does, so the simulation cannot read it |
| State | Intact while all three anchor cells are water; ruined once any is rock in the published grid. Nothing else switches it |
| Join | A session whose first ground already holds the collapse, such as a reload after 10:40, draws the ruined state from its first frame and plays no sequence. So does a reconnection, which hands the opening ground and its history over before a frame |
| Baseline | Every layer that stands the map's props stands the arch too, in the state its own cells give: the region's baseline detail, on the board and in travel, stands it intact from the literal, and the session's layer from the received ground. The join trades like for like ([world-map.md](world-map.md) §7.6, #1488), so a travel waits for the arch's model as for every prop's (#2265), in the copy its session's quality draws (#2378). On the board the 570 m arch draws about 29 px, at canonical scale, where the frame holds Sorrowgate's detail: a tall window's does, and a wide one's two details are nearer regions ([world-map.md](world-map.md) §7.5) |
| Locality | Both states stay inside the anchor cells and the one-cell ring a ground delta re-shades. A delta elsewhere never touches the arch |
| Budget | One instance from the prop reservation, spent after the fields and before the scatter: four calls standing, 12,000 triangles at most. With the look's 50,356, that is 62,356 of 120,000 |
| Scatter | Nothing on open ground whose footprint meets the plan of the state drawn. Today that removes nothing: on the literal no placement meets the intact plan, and after 10:40 none on open ground meets the ruined one; a crag on the wall's top stands on rock, outside the rule (held by `archStudy.test.ts`, both grids) |
| Runtime | One registry row, read by slug. A layer draws any map's landmark list, so no code names Sorrowgate |

The baseline row took a decision. Drawing the arch in the session's layer alone would make
it appear at the join and vanish at the swap, the defect #1488 removed for every other prop.

**Isolation.** The arch draws on the prologue's mission look and on no other. The campaign
board's world wears that look, so it stands the still copy above ("Baseline"). Radicals on
the same ground, every other mission and every skirmish draw no landmark, no arch light and
no new motion, and re-entering one after the tutorial inherits nothing from it. One predicate
reads it (`archStudyEnabled`, in the shape of `seabedDetailEnabled`). While this was a study,
only a development build opened with `?arch-study=1` drew it. Since 23 December (§11) every
build does, and `?arch-study=0` takes it out of a development build for an on/off pair.

## 8. Light and motion licence

The licence lives in [style-neon-noir.md](style-neon-noir.md#the-arch-studys-licence) for
light and suspended matter, in [habitats-art-brief.md §5](habitats-art-brief.md#5-sorrowgate--the-city-nobody-lives-in)
for motion, and in [graphics-standards.md](graphics-standards.md#6-performance-one-world-scene-on-measured-budgets)
gate 6 for cost. Its numbers:

| What | Bound | Reduced motion |
| --- | --- | --- |
| Lamps | Four, on the intact state's south face, two on each pier, +20 to +40 m, at least 40 m apart; `civic-lamp` glass at an effective emissive luminance of at most 0.11, under the ember's 0.18. None on the ruined state | Held at their steady level |
| Lamp pools | Each lamp lights the arch's own stone within 20 m, falling to nothing there, so no two pools overlap. The brightest lit stone stays under its lamp, under a vent ember's mean breath, and under the escorts' brightest lamp pixel in the same frame, so the flight stays the first read. Lit stone is what a pool lights: a part the rig's key already holds over a lamp's glass, as lamp 1's housing rim and a rib's end beside it are at C, is not the pool's (21 December, §11). Nothing else takes the light; no scene light, shadow or halo | Steady with their lamps |
| Flicker | A lamp dips to 60 % for one or two 200 ms buckets, at most once in any 2 s; no two lamps dip in one bucket; never above the steady level | No dips |
| Sift | At most 8 sites on the intact state and 4 on the ruined; at most 256 motes; sinks only, at no more than twice the marine snow's rate, stepping on the 5 Hz grid as the field haze does; the silt colour, capped at 0.10 of it | Held still |
| Sway | At most six hung fittings, at most 1.5 m at the free end, periods 9–14 s; each fitting's axis is its own, spread over at least 120° across the set | Held at rest |
| Collapse | Starts on the received ground change. Lamps dark on the first bucket; the ruined state's debris down the new wall's south face for at most 4 s. The arch comes down in its own stones, all of them under the floor within 4 s and none past Z +150, with the picture of the new rock coming up behind them, whole within 5.1 s ([§12](#the-fall-of-the-stones)). Its dust is lit, in at most 384 puffs, as tall as the arch, their hearts at most 300 m out, settled by 21 s ([§12](#the-dust-of-the-fall)) | A cut to the ruined state, with no stones and no dust |

Before 10:40 the lamps mark the station the flight holds. After it the Upper Concourse's
lamps are again the one warm thing in the frame, which is the way up (#1533). The
collapse dresses the ground change; it never delays, precedes or replaces it. What the client
tells is the new ground's from the frame it arrives in: where an order goes, the depth a
readout gives, the survey's ink. The *picture* of the new rock alone may follow, by at
most 5.1 s and only while the arch's own stones come down, with what is drawn on the ground.
Drawn at once, the rock covered the arch before a stone could move.

## 9. Shot specification

**Planned evidence, not captured results.** Use the real client through
Tutorial → briefing → Descend, with both canvases and the current HUD.
Use fresh matched sessions, default palette, default water/halo settings and 100% HUD
scale at 1920 × 1080, DPR 1. Keep ordinary idle poses and no selection for opening
comparisons. Wait for all six hull models; name the array fallback rather than counting
it as a seventh model.

The opening quartet is captured at T+00:30, within one second, one fresh session per
station if needed. This precedes the delegations' 04:00 move to their stations; it does
not promise an empty contact log. Keep only server-resolved contacts, without adding
or suppressing parties for composition.
If loading misses that window, repeat the session; never stop or accelerate the server
clock. Record the actual mission tick and camera pose for every frame.

| Shot | Camera specification | What the owner judges |
| --- | --- | --- |
| H — gameplay opening, primary | Actual unmodified opening camera; save its focus, distance, pitch and yaw in the before record and reproduce them exactly after | Flight → arch → depth; meaningful improvement at the player's real opening view, without HUD concealment |
| C — construction and escorts | Focus (2700, 2200), depth 1300 m; distance 420; pitch 15°, yaw 25°, since 3 December (§11): the east pier, its shoulder and the ring's haunch with two escorts. It was focus (2550, 2200), depth 1450 m, pitch 35°, which looks under the tall arch | Physical thickness, distinct materials, lamp pools on stone only, foundations and unchanged hull silhouette/emission |
| L — low court | Focus (2550, 2750), depth 1450 m; distance 650; pitch 12°, yaw 0° | Arch and distant public ground occupy different depth planes; no floating supports or obstructive facade |
| S — survey | Focus (2500, 2000), on seabed; distance 6500; pitch 55°, yaw 0° | Route and basin remain readable; detail does not turn into a second chart grid |
| T — transit pair | H's horizontal focus, distance and angles; capture at 10:35 and 10:55, recording any ground-driven focus clamp | Intact/ruined continuity, loss of the arch route, readable lock, lamps dark; compare before/after implementations at each matching beat |

C and S start from the [existing capture recipe](screenshots/issue-979/capture.mjs);
L deliberately lowers the pitch to cover the difficult end of the camera range.
These are proposed stations, not a claim that an unbuilt arch fits them. Resolve any
framing problem on the baseline, record the revised pose, and recapture both sides.
Never give only the after image a more flattering angle. Camera distances are capture
inputs, not new gameplay or asset dimensions.

Supply an unedited 12-second clip at C: four seconds held, a short ordinary horizontal
move by one selected escort within the court, then Stop and the settling view.
Show the live flight reading and existing wake; no dive or unlock. Since 3 December C's
focus stands 150 m over the escorts, and an order given with the focus raised lands on the
focus plane, so the move is filmed from C's pose with its focus at the escorts' depth,
1,450 m, and ordered onto the deeper water north of z 2,250 m, since an order over the
court's floor follows it 20 m down (21 December, #1683). Repeat the clip with
reduced motion. It must read as a quiet occupied place, not a still made lively by
post-processing. Demonstrate sonar and construction refusal separately, with their real
feedback, rather than triggering either to improve the frame.

Supply a second 12-second clip at C with no input: the sift, the sway and the lamps alone.
Repeat it with reduced motion, where all three hold. Then supply an unedited clip at H's
pose from 10:38 to 10:56 of the authored clock: the received change, the debris, the
dust, and the settled ruin. Repeat it with reduced motion, which cuts to the ruin with no dust.
Record the tick the ground change arrived and the frame the sequence began. Reload the page
after 10:40 and show the ruin standing from the first frame, with no sequence.

Pair C and L with the study on and off, at the same tick. Read the brightest lamp-glass
pixel, the brightest lit-stone pixel and the frame's dark fraction, then a vent ember's
mean breath at a C-matched station on the West Approach's nearest chimney. The lit stone
must sit under both and under the escorts' brightest lamp pixel in the same frame, and the
frame inside the 85–90 % darkness budget, which is 95–97 % at C under the tall arch (§11,
3 December). One escort's pixels at the same SIG must not
change between the pair. A pixel on a hull's edge mixes the hull with what stands behind it,
and that blend is not the hull changing (21 December, §11): the clause holds while no pixel
further in is drawn differently.

The non-target control is the standard `ventfront-divide` match with the study requested,
compared with it off. Also return from the tutorial to that standard path and inspect
material/cache isolation. Repeat H and C with the supported colour-vision palettes and
reduced motion; do not accept a direction that only works in the default palette.

### Evidence record and budgets

Every pair names base/candidate commits, mission/time, entry route, study on/off,
viewport, DPR, palette, motion and water settings, requested and actual camera poses,
model/fallback counts and the actual GPU/renderer. Keep the current HUD, captions
outside the image, and raw PNGs alongside any annotated comparison. A drawing or
paint-over is labelled as such and never occupies the in-engine evidence column.

The future prototype must remain within [gate 6](graphics-standards.md#6-performance-one-world-scene-on-measured-budgets):
its calls and its 400,000 triangles across the whole frame, which bound a match until
30 December 2026, including the prop layer's
existing reservation of roughly 30 calls / 120,000 triangles and 600 instances.
The arch's own share is gate 6's study line: four calls and 12,000 triangles standing,
and one `Points` for the sift. There is no other new budget or presumed headroom. Measure at
least 240 frames per station;
report both painters' CPU work, frame interval, texture/target memory and every pass.
GPU cost needs a named desktop GPU, unpaced and queued measurements at DPR 1 and 1.5;
software-rasteriser timing is not acceptance evidence. Read C's GPU time with the pools
on and off.

Run those performance stations separately from the time-matched stills when necessary.
No build runs during capture. Cover first load, pending-load rebuild, the received
ground delta, the collapse sequence, reduced motion, re-entry and teardown. Shape
acceptance additionally requires neutral-light intake and an independent hull reviewer;
the integrated scene requires a fresh loop critic. Neither substitutes for the owner's
visual judgement.

## 10. Approval and stop

The owner approved the placement route and the prototype's boundaries on 26 October (§5).
On 27 October the owner approved the asset commission by name: the arch's block in
[asset-prompts-3d.md](asset-prompts-3d.md#block-4b--public-landmarks-authored-no-faction-no-sig),
inside §6's fit, recorded on the pull request that carries it. Model and code work for the
study start from these documents once they are on `main`. Production stayed unchanged until
the owner shipped the arch (§11). Any further approval the study needs is named the same way; a merged
documentation pull request, silence or an image score is never one.

The eventual prototype succeeds only if the owner can accept all of the following in
the paired evidence:

- H reads as a substantial civic place, with the flight first and the arch second,
  without relying on a close-up, extra glow or explanatory labels to supply its volume.
- C distinguishes masonry, exposed structure, sediment and the retained hull laminate;
  surface detail is subordinate at S and does not shimmer during camera movement.
- The lamp pools light only the arch's stone, under their lamps, a vent ember's mean and
  the escorts' own lamps; the frame keeps its darkness budget, and no hull reads brighter
  with the study on.
- L conveys layered water and the authored drop; H/S still let a player understand
  the court and route without changing map geometry or revealing other parties.
- T agrees with the received collapse, preserves the lock and leaves no intact false
  opening or lit lamp; the prototype changes neither mission timing nor movement.
- The sift only sinks, the sway states no bearing, and the collapse begins on the
  received change and never on a reload.
- The motion clips remain restrained and readable with reduced motion; controls,
  palettes, non-target rendering and the existing graphics gates still hold.

No beauty score replaces that decision. A close-up that passes while H fails is a
failed study. A missing light permission, placement contract or affordable geometry
is a reported blocker, not a licence to bypass a gate. Later implementation uses one
development loop with its existing three-round cap; this brief spends no implementation
round and authorizes no game-wide rollout. #1669 spent that loop, and §11 grants one more.

## 11. The normal-view refinement

On 29 October the owner reviewed [#1676](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/1676)'s
frames ([issue-1674](screenshots/issue-1674/README.md)) and approved one further refinement,
for [#1683](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1683). H shows a real
landmark, but it reads as a dark slab in a sparse court. C does not separate masonry, ribs
and sediment, and L and S lack depth separation. Those were visual findings. This section
records what was measured behind them, what the owner permitted, its bounds and the cap
([#1682](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1682)).

### What the frames show

- **The rig lights the far side.** The conn view's key stands at (−1400, 2600, −900) and its
  rim at (0, 900, −3000), both north of the arch (`PerspectiveView.ts`). The arch's working
  face is +Z, south. A south face takes the ambient and the environment and no key or rim; a
  top takes 0.84 of the key. Read by hand on boxes over `d-H-on-H-030s.png`, H draws the
  model in two tones: the deck at about sRGB 21/30/40, the span's south face 13/19/25, the
  court floor 12/19/22, the floor inside the opening 11/18/22 and the pier faces 5/7/10. The
  piers read darker than the floor, as holes rather than masses, and the opening matches the
  court.
- **The materials sit at one dark matte value.** After the prop ceiling (style-neon-noir's
  "The runtime owns value") the arch's diffuse is 0.060 silt, 0.041 masonry and 0.025 ribs,
  all at roughness 0.9–1 and metalness 0. Under the ambient and the environment alone, ribs
  and masonry at C sit within 10 of 255 of each other. The 0.06 ceiling sits under the
  darkest faction's lifted cladding, 0.067 (`rosterModels.ts`), so a prop never reads as a
  contact.
- **H, L and S are darker than the budget.** Near-black, luma under 25.5, is 98.7 % of H with
  the study on and 99.5 % off, 98.1 % of L and 99.1 % of S. Only C, at 86.8 %, is inside the
  85–90 % budget.
- **The relief is below a pixel's reach at H.** H draws 0.57 px a metre, so the 7 m recess,
  ribs 3.5 m deep and 1.5 m drum setbacks draw 1–4 px. The twelve deck-ledge drifts, the brightest
  material on lit tops, read as warm dashes at H and S, the second chart grid §9 warns of.
- **L has no plane between the arch and the wall.** The arch's south face and the Descent's
  wall 447 m behind it face the same way under the same ambient, with no grade between.
- **No surface map can land yet.** The model's buffers carry no UV0, so a course map needs the
  script to lay UVs and §3's map ledger first.

The shape reading is the model-of-record author's, taken read-only for this section.

### Decisions of 29 October

| Question | Recommended | Owner's decision |
| --- | --- | --- |
| Light and material | Reflected court light and material contrast on the landmark alone, behind the flag. Retaining today's limits leaves shape alone to act, which the author expects to give "a slab on two supports". Moving the shared rig relights every hull and prop, a production change | **As recommended** |
| Shape | Proud piers, real drum setbacks and fewer drifts; deeper ribs buy nothing at H | **All four, deeper ribs included** |
| Water at L | Unchanged, expecting the bounce to lift the arch off the unlit wall | **A study-only distance grade** |
| Further rounds | One new development loop of three rounds | **As recommended** |

The water decision went past the recommendation, so
[art-direction.md](art-direction.md#reading-the-water) carries it as a licence, as
[style-neon-noir.md](style-neon-noir.md#the-arch-studys-licence) carries the light.

### Decision of 30 October

The first round of #1683 built every change at its bound and read H against the criteria below
([issue-1683](screenshots/issue-1683/README.md)). The piers read 1.1 and 0.9 luma over their
floors, against 5, and near-black rose from 98.7 % to 98.8 %. The projection under
"Acceptance at the opening" had been taken in linear light. The view tone-maps the arch with
ACES at exposure 1, which divides by 0.6, and three's fit returns zero below about 0.0034. A
south face lit by the ambient, the bounce and the environment alone sits in that toe, so the
3.3× gain moved it from about 2 luma to 4. The court floor is unlit and not tone-mapped, so
it reads 17 either way.

| Question | Recommended | Owner's decision |
| --- | --- | --- |
| The court bounce's bound | State it in display terms, as the outcome the 29 October projection promised; the alternative was to amend H's acceptance and keep the faces dark | **As recommended** |

The second round swept the gain on the ambient at H, L and C. At 7, the least that held "H,
masses", the span face at L rose to within 3.4 luma of the Descent wall; at 10 it stood 8.1
over it, H's piers 10 over their floors and under the escorts' laminate, and C's near-black
88.7 %. At 12 H's piers met the laminate and C fell to 83.4 %. H's near-black read
98.71–98.77 % at gains 7 to 11, with the grade on or off, against 98.71 % before the
refinement, and fell to 98.63 % only at 12; the grade adds 0.03–0.06 point of it. At C's fixed
pose the west capital lies under the HUD's orders panel, where the GL canvas reads it at 20.4,
and the east one off the frame.

The third round read each pier face on its own rows, between its edges projected through the
frame's camera, and swept whole gains from 5. At 8 the span face at L stood 4.95 over the wall;
at 9 it stood 6.5 in two readings, with H's piers 8.3–9.2 over their floors and about 4 under
the escorts' laminate. So 9, not 10, is the least that holds both. At H the capitals' south
faces are 2–3 px tall: they read 18.9–19.1 and 20.2–20.3 at 9 and 24.0 and 25.7 at 12, where the
capital windows already pass the escorts' laminate, so no gain read inside the bounds lifts both
over near-black. The 16 px
windows had read 29.5 because they took in the key-lit tops.

| Question | Recommended | Owner's decision |
| --- | --- | --- |
| The bounce's gain | The least at which "H, masses" and "L" both hold, 10 as first read; the bound as first worded gave 7 and failed L | **As recommended**, then 9 (below) |
| "H, darkness" and "C"'s capitals | Read H's darkness with the grade on as a rise of at most 0.1 point, and the capitals at H, where both stand on screen; the alternative was to leave both as open findings | **As recommended** |
| The gain, in whole steps | 9, the least whole gain holding "H, masses" and "L"; keeping 10 was the alternative | **As recommended** |
| "H, capitals", read on the faces | Each face reads above the court floor's window beside it; the alternatives were the capital top and face together, or an open finding | **As recommended** |

The bounce's row and the acceptance below carry these decisions. Nothing else in the table
moves, and the round cap stands: rounds 1 and 2 are spent, and the third is the last.

In the fourth round the mask tagged each pier fragment with its mass and facing. Down five
columns a pier at H, in an untimed session (`sweep-H-bands.json` in
[issue-1683](screenshots/issue-1683/README.md)), the capital drew 17–21 rows at about 35 luma,
drums 1 and 0 13–18 rows each at 20–29 against the floor's 17.2, and their lit ledges about
2 px or less; drum 2 drew 0–3 rows under the capital.

| Question | Recommended | Owner's decision |
| --- | --- | --- |
| "The drum bands" | Each visible mass, at least 2 px tall over the court floor, drum 2 excepted as hidden by the proud capital; the alternatives were each lit ledge as a 2 px band, which the east pier fails, or an open finding | **As recommended** |

### Decision of 2 December

The owner read #1683's frames and asked whether an arch would not be pointed. As built the
soffit rose 20 m across the 370 m opening, from 110 m at the piers to 130 m at the crown. At
L that drew as a lintel, and at H the deck hid it: a slab on two posts. A pointed arch of
classic proportion would rise about 320 m on that opening, against §6's 150 m top, and a rank
of narrower bays would stand piers in the opening §6 keeps clear.

| Question | Recommended | Owner's decision |
| --- | --- | --- |
| The opening's profile | Pointed, inside §6: the soffit springs from the piers' inner faces at about +60 m and rises in two arcs to a point at +130 m, three and a half times the rise, with the ribs following it; the alternatives were a round segmental curve at the same heights, which reads as a bridge, or the profile as built | **As recommended** |

"Pointed opening" carried it until the reference below replaced that row. The acceptance at
the opening keeps its windows and criteria. Its readings of 30 October were taken on the earlier shape, and on an earlier
renderer, so they are re-read on this one before any is quoted again.

### The reference of 2 December

Round 6 built the pointed opening inside §6
([#2022](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2022)): a 70 m rise on the
370 m opening, under a fifth of it, whose sides leave the piers 29° from level. From the
opening camera it reads as a low gable. The owner then showed a reference in session, a
textbook figure of two gothic arches, one narrow and one wide: each side one arc that leaves
its pier vertically, the two meeting in a point, the wide arch rising about three-quarters of
its span. The structure is to have a shape in that direction, weathered. The figure is a third
party's page and is not committed; this paragraph is its record. Nothing nearer it fits under
a 150 m top: a side that leaves its pier vertically needs more than half the span in rise.

| Question | Recommended | Owner's decision |
| --- | --- | --- |
| The arch's proportion | One tall arch: the opening stays 370 m and §6's top rises from 150 m to at most 300 m, 10 m under the rock the 10:40 wall rises to, for a rise of 230 m or more, with the piers' upper masses rebuilt and the arch sprung from an impost; the alternatives were three pointed bays of about 110 m inside the 150 m top, which stand two piers in the opening §6 keeps clear, or the low point as merged | **As recommended** |

"Tall pointed arch" below carries it and replaces "Pointed opening", whose level bearing goes
with the soffit it served. §6's springing, point and top rows carry the levels. The arch now
stands through some 1,360 m of the drawn water column, from 1,600 m to about 240 m, so its
upper masses fade toward the water at their own depths, as the ordinary falloff has every
fragment do. Whether that reads is the
owner's look, taken from the frames. The span face's window moves to the crown, and every
reading is retaken.

The owner then saw the arch as first built, on the lit table and in the game, and took two more
calls the same day.

| Question | Recommended | Owner's decision |
| --- | --- | --- |
| The drifts, with no deck to lie on | Keep six, on the shoulders' ledges: four on the abutments' steps and two on the capitals' shoulders, at four heights; the alternative was none, and silt in recesses and at foundations only | **Keep the six** |
| The stepped shoulders, which read as a staircase of plain boxes from the low camera | Put to the owner as a reading, with no recommendation | **Show wear on them**: "maybe we can show wear and tear on them with chipped off parts and partially broken so they look more realistic under water been worn by currents and sea salt etc" |

"Drifts" and "Tall pointed arch" below carry them.

Round 7's critic found four calls the round had taken, or left, that are the owner's, and
round 8 raised a fifth, the last row. They were put to the owner on 3 December, who took the
recommendation in each.

| Question | Options | Owner's decision |
| --- | --- | --- |
| Whether the wear takes a bearing. The owner's words name currents; the row's "on no one bearing" is the round's reading of §5, where every licensed motion states no bearing because a current is a mechanic | No single direction, as built (recommended); or wear that follows the current the maps' dunes already draw, from the north: heavier on north faces, fallen pieces and silt to the south | **No single direction, as built** |
| Where L's arch window samples, the span's face at +136 being open water under the tall arch | The crown face 8 m under the top, as built and recommended: the one arch face on the centreline, where the wall's window lies, at rows 63 to 71 of L's frame under the HUD's bar; the ring's face at the old +136 on a haunch, about X ±165; or the ring's face at mid-rise | **The crown, as built** |
| C, which now fails both its criteria: the masks stand 4.88 apart, and near-black is 96.2 % against §9's 85–90 % | A revised pose with the darkness budget re-set to what the tall arch gives (recommended): the east pier, its shoulder and the ring's haunch from 420 m at 15°, where the masks read 5.38 apart and near-black 96.5 %, or the pier alone from 300 m, 7.40 and 96.0 %; the revised pose with the budget left failing; or the old pose. Four revised poses read 96 to 98 % near-black: the lit soffit that filled C stands 240 m overhead | **The pier, shoulder and haunch pose, with the darkness budget re-set to about 96 %**: §9's C row carries the pose, and C's budget is 95–97 % |
| "H, darkness": near-black reads 98.94 % against round 6's 98.80 % on the same renderer, 0.14 point where the criterion allows 0.1. The ring shows less lit top than the deck it replaced | Accept it as the tall arch's cost and re-anchor the criterion at 98.9 % (recommended); look for a change inside the bounds that shows more lit top; or leave it failing | **Accept it and re-anchor at 98.9 %** |
| Silt on a ledge outside any recess or foundation: eight wedges, which "Drifts" does not give and Block 4b's "along the ledges" does. Five lie on the rail shelves and the plinths' ledges, older than the tall arch. Three lay on the capitals' tops, two of them in place of round 6's wedges there; round 8 took those three off, on the reading that "Drifts" binds the shoulders' ledges, and left the five | Keep the five and leave the three off, as built (recommended): the five are parts the bound freezes below +113 m, and one lies 12 m over the west pier window's point; hold all eight to "Drifts" and remove the five too; or keep all eight on Block 4b's phrase and put the three back | **Keep the five and leave the three off, as built** |

### Decision of 16 December

On 13 December the owner looked at the tall arch on the named GPU, H, C, L and S of
[#2050](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2050)'s run, and granted
three more rounds, 9 to 11, over accepting the look. The grant names no clause, so round 9's
session read one cause off those frames and put it to the owner before building anything
([issue-1683](screenshots/issue-1683/README.md), "The leaning sides, round 9"). At H the
camera looks down on the ring's back. The lit back draws about 50 px deep at the crown and the
pointed south face about 9, at 0.57 of its height. Each side left its impost plumb, so the
facets met at 144.2° at the point, which H draws as about 159°: a hoop. "Tall pointed arch"
has let a side leave its impost within 10° of vertical since 2 December, and the merged arch
used none of it.

| Question | Recommended | Owner's decision |
| --- | --- | --- |
| The point | Lean each side 7.4° at its impost, the most at which its first facet stays within 10° of plumb: the facets meet at 130.7°, with the springing, the point's height and the opening where they are; the alternatives were about 4°, near 137°, or plumb as merged. A leaning side turns where it leaves the impost course, and the reference of 2 December showed sides that leave vertically | **Lean the sides, as previewed** |
| Rounds 10 and 11 | Decide after round 9's frames, one change a round; the alternatives were to open the ring's back in round 10, cladding fallen in one or two stretches so the ribs show from above, which amends "the ring and the opening's edge stay whole", or a cause the owner names | **After round 9's frames** |

Both were picked on a software rasteriser's frames of an uncommitted preview, at H and L and
on the lit table. "Tall pointed arch" below carries the lean, and acceptance stays the
owner's, on the named GPU.

Round 9 was built and its frames put to the owner the same day, with two more calls:

| Question | Recommended | Owner's decision |
| --- | --- | --- |
| Rounds 10 and 11, after round 9's frames | Hold both until round 9's frames are taken on the named GPU: the software frames show the point, and what is left at H is the ring's plain lit back, which is the owner's to judge there before a round is spent on it; the alternatives were to open the ring's back in round 10, a cause the owner names, or no further round | **Hold both until the GPU frames** |
| Round 9's regrade | Round 9's critic said evidence-missing, since the preview the owner picked from was not committed. Regrade against the committed target outside the count, as nothing in the look changes between the two gradings; the alternatives were to count the regrade as round 10, or not to regrade | **Regrade now, outside the count** |

Round 9's frames were taken on the named GPU on 16 December
([issue-1637/gpu](screenshots/issue-1637/gpu/README.md#the-runs-of-16-december)), and every
criterion a window or mask answers held. The owner put the last call on them on 17 December:

| Question | Recommended | Owner's decision |
| --- | --- | --- |
| The lean, and rounds 10 and 11 | Keep the lean, and open the ring's back in round 10, since at H the plain lit back is still most of what the arch shows; the alternatives were a cause the owner names, sending the lean back, or accepting the look as it stands with no further round | **Accept the look as it stands; no further round** |

The leaning arch is the accepted look of the opening.

### Decision of 21 December

§9's set was read on the accepted arch on 21 December, on a software rasteriser
([issue-1683](screenshots/issue-1683/README.md#9s-set-on-the-accepted-arch-21-december),
"§9's set on the accepted arch"). Every criterion below that `criteria.mjs` reads held again.
Two readings came back short of §8's and §9's words, and "S" below is the owner's eye, so
all three went to the owner, who took the recommendation where one was made.

| Question | Recommended | Owner's decision |
| --- | --- | --- |
| "S": whether a drift line reads as a chart mark, and whether a surface shimmers in motion | None on the look. The software clips show no true motion, so the shimmer is best called on the GPU clips | **The drift lines hold; the shimmer waits for the GPU clips** |
| §8's "the brightest lit stone stays under its lamp", at C: the rim of lamp 1's housing and a rib's lit end beside it read 125 over that lamp's glass at 98, with the pools on or off, and a pool adds at most 10 levels | It holds, as #1637 read it: lit stone is what a pool lights; the alternatives were that nothing of the arch inside a pool may read over its lamp, which reopens the look, or a GPU reading first | **Holds: lit stone is what a pool lights** |
| §9's "one escort's pixels must not change", with the study on: 140 pixels change at C and 20 at H by up to 2 levels of 255, and 240 at L by up to 27, one of them, by one level, in a hull's interior; at H 12 pixels of three contacts' hulls change by one. Two takes of either half are identical | It holds: what stands behind those edges differs between the halves, and an edge pixel mixes the two; the alternatives were that no escort pixel may change at all, which reopens the look, or a GPU reading first | **Holds: an edge's blend is not the hull changing** |

§8's pools row and §9's pair carry the two readings. No round is reopened, and neither reading
is asked for on the GPU. §9's clips were taken in real time on the named GPU the same day
([issue-1683](screenshots/issue-1683/README.md#the-clips-on-the-gtx-1070)), and on them the
owner called "S"'s shimmer the same day: no surface shimmers, and it holds
([#1683](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1683#issuecomment-7927869333)).
That was the last call on the arch.

The ember had been read at the probe's first chimney, as #1637 read it, and not at §9's, the
West Approach's nearest to the arch
([#2211](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2211)). It was read there
the same day, at (703, 2288, 1,472 m), on a software rasteriser
([issue-1683](screenshots/issue-1683/README.md#the-ember-at-9s-chimney), "The ember at §9's
chimney"): a mean of 91 to 102 with the stack's own lit mouth left out of the read, against
74 to 84 at the first read the same way, the 74 a low bound, and 103 to 108 as #1637 took
it, against 79 to 86. Every reading §8 and this section hold under the ember's mean stays
under each of those, so nothing went to the owner.

### Decision of 23 December

The look was accepted, but only a development build drew it. A player told to hold under the
arch until it falls held under an empty ring. The owner took the last call on Look Calls:

| Question | Recommended | Owner's decision |
| --- | --- | --- |
| Whether the arch goes into the shipped tutorial | Ship it now, so the first outside players ([#1578](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1578)) see what their first order names; the alternatives were to ship it after that playtest, or to keep it a study | **Ship it now** |

So every build draws the arch under the prologue's look
([#2265](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2265)), and gate 1, the light
and motion licences and the distance grade each say so. The campaign board's world wears
that look, so a travel to the tutorial stands the still copy §7's "Baseline" row gives it.
Nothing else moves: the model, the light, the motion, the mission and every number here are
as accepted.
Sorrowgate was drawn unlit then, whatever a player asked for, so what shipped was the frame
the owner judged, under the glass HUD (#2182) and the hull finishes that merged since. The lit
world reaches it since [#2378](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2378)
(§12), and is the only one since 30 December 2026.

What a look owes once, at promotion, was read on the accepted arch on 21 December, on a
software rasteriser: the three palettes and reduced motion at H and C, the `ventfront-divide`
control and the return ([issue-1683](screenshots/issue-1683/README.md#9s-set-on-the-accepted-arch-21-december)).
The clips ran on the named GPU that day, with reduced motion and without. The GPU's time is
the reading of 3 December, 0.72 to 1.11 ms at the four stations
([issue-1637/gpu](screenshots/issue-1637/gpu/README.md#the-tall-arch)); leaning the sides
since then took 12 triangles off and moved no call. The shipped tutorial's own frames, from
a production build, are in [issue-2265](screenshots/issue-2265/README.md).

### Permitted changes and their bounds

Every change holds on the prologue's look alone (§7, "Isolation").

| Change | Bound |
| --- | --- |
| Court bounce | A diffuse term on the landmark's own materials, as from the court floor: from the south and 30° below level, so the south faces and the soffit take it and the deck does not. In the rig's ambient colour, `MODEL_LIGHTING.AMBIENT_COLOR`, with no hue of its own. Its strength is bounded in display terms (30 October): the least whole gain on the ambient at which "H, masses" and "L" below both hold, and never one at which "H, order" fails, an arch pixel outside a pool reads over the escorts' brightest lamp pixel or the ember's mean breath, or an arch window over the escorts' laminate mean. The board's still copy takes none, as it takes no pool |
| Diffuse ceiling | The landmark's brightest material at most 0.10 linear diffuse luminance, up from the props' 0.06; the materials keep their tokens' hues and ratios. This crosses the 0.067 cladding floor, so "H, order" below bounds it against the escorts' cladding. The board's still copy takes it too, since it is a material value |
| Roughness | `structure_rib` 0.55–0.7, so the frame takes a sheen from the existing environment; `stone_dark` and `silt_drift` stay 0.9–1; metalness 0 throughout. The board's still copy takes it too |
| Distance grade | Public ground beyond the focus fades further into the water it stands in. The measure is a fragment's range from the camera less the camera's distance to its focus. The fog factor is every map's plus 0.35 × that excess over the reach, clamped to 0–0.35 extra and to 1 in all, linear between, and the extra is multiplied by `waterDensity`, so 0 draws none. The reach is 0.58 of the dolly, 1,500 m at the opening's 2,600 m, so it breathes with the dolly as the falloff does. Terrain and props only: the landmark keeps every map's falloff, so at L, whose reach is 377 m, the Descent wall takes the full 0.35 and the arch none. The arch takes none at C either; C's far ground takes the grade, so C's darkness is read with it on. Never a hull, contact, glow, lamp, survey ink or HUD. No hue and no new pass. The region's baseline ground, which the campaign board and a travel draw, takes none, though the props on it do; so the grade darkens the far ground at a launch's join, by at most 0.9 of 255 levels ([issue-2265](screenshots/issue-2265/README.md#from-the-campaign-board)). No match draws the grade in the lit world (§12), so since 30 December 2026 those props on the board are all it reaches |
| Proud piers | The span's south face set back from Z +72 to no further north than Z +45, the plinth and footings staying where they are. The rail bed, brackets and catenary move with the face or onto the capitals; the hung fittings stay six at most, each still at least +60 m at its lowest |
| Drum setbacks | On the piers' south faces only: drum 0 stays at Z +76, so the lamps on it do not move; drums 1 and 2 each step back 5–6 m from the one below, from 1.5 m, and the capital stands proud again at about Z +75. Each drum's core steps back with it, so the cladding stays 8–11 m thick, the fallen-cladding recesses keep their depth and the ribs follow the core. The east and west faces stay, so §6's 370 m opening holds |
| Ribs | At most 8 m deep, from 3.5 m, inside a recess at most 12 m deep, from 7 m, whose back moves with the span face. A rib is never proud of the face around its recess: its depth and its stand-off together are at most that recess's depth |
| Drifts | Five or six, from twelve, on ridged plans, on the shoulders' ledges since the tall arch took the deck they lay on (2 December); silt stays banked in recesses and at foundations |
| Tall pointed arch | Replaces "Pointed opening" (the reference of 2 December). The intact state is rebuilt above the capitals' rail shelves, +113 m, and its soffit from the springing. The soffit springs from an impost on each pier's inner side, between +25 and +45 m; from the floor up to the springing the opening is at least 370 m clear; under y 0 the footings' steps and the silt on them stand 2 to 4 m inside that line, as they did before. Each side is one arc that leaves its impost within 10° of vertical (since 16 December it leans 7.4°, its first facet 9.9° off plumb) and rises all the way, with no level run and no dip, to a point at X 0 between +265 and +285 m, 230 m or more over the springing, where the two sides meet at an angle and not a tangent. The top is at most +300 m and is not one level deck: the outline of the masonry that stands rises toward the point, a fallen block on a ledge not counted, so the silhouette is the arch's own. Below +113 m the piers' south faces do not move: plinths, drums, capitals, rail shelves and lamps, so §8 and the pier, capital and floor windows below hold. The plan, the foundations, the four materials, the 12,000 triangles a state and the ruined state do not move. The ruin's vocabulary carries up the new height: fallen cladding, the frame's ribs behind it, silt on its ledges. The abutments' steps are worn and partly broken (2 December): corners gone, edges chipped, a step's end fallen away, no two alike, at no regular spacing and on no one bearing, since wear that points one way states a current. What has fallen lies on the ledge below it or is gone; none lies in the opening or on a capital's south edge, and none hangs. The ring and the opening's edge stay whole. No lamp is added and no fitting beyond the six hung, each still ending at least +60 m up |

The 29 October shape changes sit inside §6's plan and levels and
[Block 4b](asset-prompts-3d.md#block-4b--public-landmarks-authored-no-faction-no-sig)'s
text as they stood, so neither was amended for them. The pointed opening added §6's springing
row and Block 4b's sentence on the profile; the tall arch amends §6's springing, point and top
rows and Block 4b's row and prompt. The ruined state, the lamps, the node names and gate 6's
study line, four calls and 12,000 triangles a state, are unchanged: the model was 2,412
triangles intact and 732 ruined before the refinement, 2,626 and 732 after the 29 October
changes, 2,698 and 732 with the pointed opening, 2,494 and 732 with the tall arch, 2,642 and 732 with
its shoulders worn, and is 2,630 and 732 with its sides leaning (#1683).
The author builds them; intake and the hull reviewer grade them before the integrated loop
critic does.

Unchanged too: §8's lamps and pools, every hull's pixels and SIG, hidden information, the
gameplay ground, the flight, the HUD, the shared rig, exposure, bloom, the acoustic veil and
every non-target render. No surface map is licensed this round.

### Acceptance at the opening

These are necessary, never sufficient: §10's criteria still hold, and the owner's visual
judgement decides. Each is read on §9's matched frames, before and after. A window is a
square centred on a model-space point projected through the frame's recorded camera, as the
probe already projects `lamp_N`: 16 × 16 px at H and 8 × 8 px at L. A mask is the probe's
per-material render of the same frame, a material's pixels outside the pools. No such render
exists yet: #1683 first adds a development-only per-material mask read to the probe, as the
lamp mask was added. The probe changes nothing in the scene, so the before set is captured
with it over the base commit's scene. The before readings are taken on #1683's before set
by the same windows and masks, and each window is
drawn on that before frame to show where it fell. The points, in model metres:

| Window | Point |
| --- | --- |
| Pier mass, west and east, at H | (∓235, +100, +76): the capital over the fallen-cladding recess |
| Court floor, west and east, at H | (∓235, +12, +130): the floor ramping into the chamber, 50 m south of each pier |
| Opening floor, at H | (0, 0, 0): the anchor |
| Crown face, at L | The arch's south face on the centreline, 8 m under its top: (0, top − 8, the face's Z), moving with both. It was the span's face at (0, +136), which is open water under the tall arch |
| Descent wall, at L | (0, +60, −375): the Descent's wall two rows north, seen through the opening |

On 29 October this section projected that a pier's south face would gain at most about 3.3×
in linear light (2× from the bounce, 1.67× from the ceiling), on the measured 5/7/10 about
16/20/26, luma about 19.5. That projection ignored the tone curve's toe, and the first round
measured about 4 (the decision of 30 October above). The bounce's bound is now the reading
itself.

- **H, masses.** Each pier's window reads at least 5 luma brighter, by mean, than the court
  floor's beside it, and the opening floor's at least 5 darker than both piers'. The
  capitals and the drum bands draw as separate lit bands at least 2 px tall: read on the
  mask's band tags down five columns a pier, the capital, drum 1 and drum 0 each draw at
  least 2 px tall with a mean over the court floor's window, each a separate mass. Drum 2 is
  excepted: the capital stands 10 m proud of it, so at H it draws at most a few rows under the
  capital, and none where its cladding has fallen (30 October).
- **H, order.** The flight stays the first read: an escort's pixels do not change with the
  study on, no arch pixel outside a pool is brighter than the escorts' brightest lamp pixel
  or a vent ember's mean breath (§9), and no arch window outside a pool reads brighter, by
  mean, than the escorts' laminate mask in the same frame.
- **H, darkness.** Near-black, read with the distance grade on, rises at most 0.1 point from
  98.9 %, the tall arch's reading (3 December; 98.7 % before it), and stays at or above
  85 %, as at every station (30 October).
- **H, capitals.** Each capital's south face, read on its own rows, reads above the court
  floor's window beside it, by mean, at H, where both stand on screen (30 October; C's pose
  of that day put one under the HUD and the other off the frame).
- **C.** The `structure_rib` and `stone_dark` masks differ by at least 5 luma, by mean, and
  near-black lies inside 95–97 %, both at §9's pose of 3 December. C met §9's 85–90 % budget
  only while the lit soffit filled its frame, and that soffit now stands 240 m overhead.
- **L.** The crown face's window and the Descent wall's differ by at least 5 luma, by mean.
  The window lay clear under the HUD's top bar at L when the look was accepted, so a taller
  arch or a lower pose would have put it out of the frame (3 December, kept). The glass strip
  that replaced the bar ([#2182](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2182))
  ends 12 px lower and covers five of the window's eight rows, so L is read off the world's
  own canvas, under the HUD.
- **S.** No drift line reads as a chart mark, and no surface shimmers in motion. The owner
  held the first on 21 December, and the second the same day on the GPU clips.

The evidence is §9's whole set: H, C, L and S at T+00:30, the transit pair, the motion clips,
reduced motion, the palettes, the `ventfront-divide` control, and GPU time with the bounce and
grade on and off on a named desktop GPU, the grade read at L and S, where most ground is on
screen. The before set is today's study at the
refinement's base commit, beside the study off.

### The cap

The owner granted #1683 one new development loop of three rounds. Reaching it is a stall:
the pull request stays open with its findings listed, and there is no reset and no fourth
round without a new written grant. Promotion was a separate written decision, taken on
23 December (above).

On 30 October, with round 3's critic leaving "H, masses"'s band clause open, the owner granted
a fourth and a fifth round of #1683 for that clause alone. Reaching the fifth is a stall as above.

Round 4 closed that clause, and the fifth was not run. On 2 December the owner granted #1683
three more rounds, with no clause named. Reaching the third of them is a stall as above.
Round 6 was the pointed opening. Rounds 7 and 8 are the tall arch, and round 8 is the last of
the grant.

On 13 December the owner granted rounds 9 to 11, again with no clause named (the decision of
16 December). Round 9 is the leaning sides. Reaching round 11 is a stall as above. On 16
December the owner let round 9 be graded a second time outside the count, its first critic
having found no committed target, and held rounds 10 and 11 until round 9's frames are taken
on the named GPU: neither is spent. On 17 December, on those frames, the owner accepted the
look and took no further round, so the grant ends at round 9 with two rounds unspent.

## 12. In the lit world

*Accepted as built by the owner on 27 December 2026
([#2378](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2378)), on
[the GTX 1070's frames](screenshots/issue-2378/gpu/README.md), all but the fall, whose dust
is [#2429](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2429)'s. It was built on
[a software rasteriser's](screenshots/issue-2378/README.md).* Everything above was accepted on
the unlit frame the prologue drew until then. This section is what a match draws, and since
30 December 2026 it is the only one
([graphics-standards.md](graphics-standards.md) gate 6, "One graphics standard").

The prologue is the first match a new player sees. So it is lit by
the rules that light every other mission
([art-direction.md](art-direction.md#what-is-built-at-high)), and what is its own, the
paving, the arch and its lamps, is drawn in that light. No number of the light is new.
Radicals, on the same map, keeps the silt alone and stands no arch.

| What | As §8 and §11 were accepted, unlit | In the lit world |
| --- | --- | --- |
| The court's ground | The masonry, painted on the bake: mottle, and the joints of the paving where the biome is Coral Ruins | The same masonry on the lit ground, and no silt relief under the paving: a dune's trough there read as the shadow of nothing. The ground round it takes the relief every lit ground has, and the vents' floor its cracks |
| A lamp | Lights the arch's own stone within 20 m, and nothing else | That, and it is a civic light of the world: it pools on the floor, glows in the water and lights a hull beside it. The two on a pier share the power two lamps of one place have |
| The arch | On the canvas, under the rig, its pools and its bounce | In the world pass, under the same three. An own hull's searchlight lights its stone, and is stopped by it |
| The hulls | The Commune's laminate | The surface every own hull wears |
| The far ground | The distance grade | None: the lit water takes the far ground of itself |
| The collapse | Lamps dark, debris, a cloud too dark to see. The arch is gone in the frame of the change | The lamps dark and the debris the same, and the lamps' light leaves the floor and the water in the same frame. The arch comes down in its own stones ([below](#the-fall-of-the-stones)). For the cloud, dust that can be seen ([below](#the-dust-of-the-fall)) |
| A roof | Plain, as accepted (#2373) | The stone relief every roof has |

**The lamps have a whole civic light's power, as every lamp of the city has.** The owner took
it over half on Look Calls, 27 December 2026, on software frames
([both](screenshots/issue-2378/lamps-half-or-whole.jpg)), and took their light steady, as a
vent's is, over one that gutters with the glass. At H:

| | §11's readings | The windows round the four lamps | What it looks like |
| --- | --- | --- | --- |
| **A whole civic light (taken)** | "H, capitals" fails in the east, 24.8 under 26.2, for the lamps light that floor. Every other window reading holds | 64 to 93 | The lamps are the court's brightest place. At C their glow covers the pier's foot |
| Half (recommended) | Every window reading holds. "H, capitals": west 19.9 over 16.8, east 21.5 over 18.7 | 42 to 53 | The pier's cladding and the lamps' glass are still read in the light |

So two of §11's rules do not bind here. "H, capitals" does not hold in the east. And the
lamps are read before the flight, where §9 asks for the flight, then the arch: the same windows
read 20 to 23 in the unlit frames accepted, and the escorts' laminate 34 to 35 in all three.

The rest of §11 in the lit world ([readings](screenshots/issue-2378/readings), printed by
`criteria.mjs`): at H each pier's window stands 8.9 (west) and 6.5 (east) luma over the
court floor's beside it and the opening's 20 under both, and no window of the arch is
brighter than the escorts' laminate, 32.7 against 34.2. At L the crown face stands 10.2 over
the Descent wall with no grade drawn. Its darkness budget is the unlit frame's: here the flora and
the lamps glow in the water. The per-material mask reads the canvas pass alone, so C's rib
and stone, and H's bands, are not told apart there.

The numbers above are the software rasteriser's. On the GTX 1070 two of them cross their
line by about a point: "H, capitals" holds in the east, 26.7 over 25.9, and the arch's
brightest window passes the laminate, 33.6 over 33.2
([the run](screenshots/issue-2378/gpu/README.md#the-arch-studys-readings)).

### The fall of the stones

*Accepted as built by the owner on 28 December 2026
([#2435](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2435)), on
[the named GPU's frames](screenshots/issue-2435/gpu/README.md), where gate 6 passes at 2.67 ms
of 8. How it was built and picked is in [issue-2435](screenshots/issue-2435/README.md).*

The file holds the arch whole and in ruins, and nothing between. So at 10:40 the standing arch
was swapped for the ruin in one frame, behind a wall of rock that covered both. The owner,
27 December 2026: "The collapse would need a couple of seconds for the structure to fall
apart." On 28 December they picked from three films on Look Calls. **All at once**, every
stone lets go and the arch is down in 2.5 s: quick, and hard to follow. **Sinking** in one
piece for a second and then shattering, it is down in 3 s, and its breaking is lost in the
dust. **The crown first** is taken (recommended): the crown drops out, the two sides stand a
moment and topple in after it, and the feet go last, down in 4 s. What gives way is seen.

- **They are the arch's own stones.** A solid of the file is a stone. The ring is cut into
  voussoirs of ten degrees, and a block wider than a stone is cut again, out of line as bonded
  masonry is: 218 stones, in the standing arch's own materials. Until one lets go they are the
  arch exactly, so the frame of the change shows what the frame before it did, but for the
  lamps.
- **None falls on the flight's station.** What falls from high goes south, to the new wall's
  face, where it is seen against the rock. However a stone turns, no corner of it passes
  Z +150, the ruin's own rubble. The flight's seats begin at Z +155. Over a hull in the span
  itself they do fall, as it goes out from under them (below).
- **The rock comes up behind them.** Its picture starts 1.6 s after the change and heaps up in
  lumps, beside the arch first: whole after 4.5 s there, and after 5.1 s at the ends of its
  row. Its paint, the map's rim, the ground round the map and what stands on the rock come up
  with it. The survey's ink does not wait: it says where rock is, and rock is there.
- **What is drawn on the ground goes with the drawn rock** (recommended, taken): the camera's
  focus, a building, a hull's shadow, the floor a lost one sinks to, the aim of its beam, and the
  foot of a mark or of an unknown contact's column. Put on the new ground at once, a view centred
  on the arch leapt 300 m up and off the fall, and a shadow in the span lay up there in open water.
  Easing the camera up alone would leave the shadow there. A free flight alone is stopped by the
  new rock from the first frame: an eye let in under the arch would be shut in it.
- **A hull the rock closes over goes out from under it** (the owner's pick of 28 December 2026,
  [#2453](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2453); accepted as built the day after,
  on [the GTX 1070's frames](screenshots/issue-2453/gpu/README.md#the-last-two-views)). It
  is drawn beside the new wall at its own depth, as beside any wall
  ([art-direction.md](art-direction.md#camera--projection)), and gets there by degrees in the 1.6 s
  before the rock starts, with its ring, its beam and its shadow. Where the ruin is shown at once
  it is there at once. From 1,450 m, the flight's own depth, that is 90 m in the middle
  case and 210 m at most ([issue-2453](screenshots/issue-2453/README.md#under-sorrowgates-arch)). The
  simulation is raising it the while, 15 m of depth a second
  ([mission-sorrowgate.md](mission-sorrowgate.md) §9), so it goes up the wall's face for 83 s and in
  over the top, unless it is sailed out before.

  Each way had one leap in it. **This one** draws the hull on the side of the wall its place falls to.
  So one that sails across the middle of the rock, about y 2,095, changes sides in one frame, 305 m
  through the wall at the flight's depth. From under the arch's marker, at y 2,125, it is on the
  court's side, where the mission sends the flight next. **The other way** is the one the fall was
  accepted with: the rock carried the hull up in the picture and left it on top. There it stood 282 m
  over its own depth as drawn, with its ring at the wall's foot, and dropped down the wall in one
  frame, by whichever side it sailed out.
- **The old floor keeps what is on it until then.** Its ruins, corals and vents stand, smoke
  and shine where they did, and their light goes out as the rock comes over it. Switched off
  with the change, they left a dark floor lying bare for 1.6 s.
- **The stones throw no shadow.** A hull's searchlight lights them as it lit the arch, and shines
  on between them. The ruin stops it once the rock is whole.
- **The frame of the change is a cheap one.** The new paint is not drawn for 1.5 s, so it is
  baked a column of cells a frame until then, and only the heights that moved are read again.
  Baked and read at once, they held the page for 0.3 s on the named GPU's machine
  ([#2440](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2440)), where that frame
  takes 50 to 67 ms now. No shader is built in it: the stones' are made ready while the arch
  stands, on the layer that draws them, and the roofs, the vents' embers and what stops a beam at
  a prop keep theirs when the ground is dressed again.
- **It answers the received ground change and nothing else**, as §8 has it, under an arch that
  a frame has shown standing. A reload, a reconnection and reduced motion show the ruin at once.
  In a page that is hidden the fall runs
  on unseen, and is not played late. What each stone does is a hash of its own number, the same
  on every client.

It is three draws in the world pass for 4 s, 4,186 triangles, beside the ruined state's four.

Its numbers are SPEC. Metres are the model's, the arch's foot at 0: along the span, up, and Z
toward the court. Of a pair, a stone's own is by chance between the two.

| What | In `HIGH_GRAPHICS.ARCH_FALL` | Value |
| --- | --- | --- |
| When the last stone is under the floor, seconds after the change | `END_S` | 4 |
| A solid longer than this is the ring, metres | `RING.SPANS_M` | 300 |
| How high the point is that it is cut round, metres | `RING.ABOUT_Y_M` | 20 |
| A voussoir, degrees | `RING.EVERY_DEG` | 10 |
| How far each cut is before or after its place, by turns, degrees | `RING.OFF_DEG` | 1.6 |
| Where a voussoir is cut through its depth, Z metres | `RING.THROUGH_Z_M` | -25, 9 |
| A solid lower than this is a block, metres | `BLOCK.UNDER_M` | 60 |
| About how long a block's lumps are, metres | `BLOCK.ALONG_M` | 48 |
| About how deep they are, metres | `BLOCK.DEEP_M` | 64 |
| How far their cuts scatter, of a lump | `BLOCK.OFF` | 0.36 |
| How far round from the top the crown reaches, the springing being 1 | `CROWN` | 0.2 |
| What stands under this is a pier, metres | `PIER_TOP_M` | 110 |
| When the sides let go, from the crown's edge to the springing, seconds | `LETS_GO_S.SIDES` | 0.84, 1.44 |
| When the piers do, from their tops to their feet, seconds | `LETS_GO_S.PIERS` | 1.52, 1.84 |
| How much later a stone may by chance, seconds | `LETS_GO_S.LUCK` | 0.16 |
| The pull on a stone, drawn metres a second each second | `PULL_M_S2` | 95 |
| The speed the water holds it to, drawn metres a second | `SINK_M_S` | 175 |
| How fast a stone turns, radians a second | `TURN.RAD_S` | 0.34, 1.105 |
| How soon it comes up to that, the higher the sooner | `TURN.EASE_PER_S` | 1.8 |
| Its axis along the span | `TURN.ALONG` | 0.1, 1.3 |
| Its axis up | `TURN.UP` | -0.3, 0.3 |
| Its axis toward the court, by its side of the arch | `TURN.OUT` | 0.9 |
| How soon a stone gets where it goes over the floor, the higher the sooner | `OVER.EASE_PER_S2` | 1.1 |
| How far the sides go in over the opening, metres | `OVER.IN_M` | 75 |
| How soon round from the top a stone goes that far, one over the share | `OVER.IN_BY` | 2.2 |
| How far the piers go out, metres | `OVER.PIERS_M` | 22.5 |
| A stone's own share of either | `OVER.SHARE` | 0.6, 1 |
| How far short of the new wall's face a stone may land, metres | `OVER.SHORT_M` | 20 |
| What stood this high goes all the way to the face, metres | `OVER.HIGH_M` | 200 |
| The least of the way any goes | `OVER.LOW` | 0.12 |
| What stood north of this goes less far, Z metres | `OVER.NEAR_Z_M` | -10 |
| How much of the way that is | `OVER.FAR` | 0.55 |
| When the ruin's own last pieces come down the face, seconds | `DEBRIS_S` | 0.9, 4 |
| How far under its place the ruin's heap waits, metres | `RUBBLE.UNDER_M` | 75 |
| How much later than the rock it comes up, seconds | `RUBBLE.LATER_S` | 0.3 |
| When the rock starts, seconds | `ROCK.STARTS_S` | 1.6 |
| How long a place takes to rise, seconds | `ROCK.RISES_S` | 2.5 |
| How far along the span the last place to start is, metres | `ROCK.ALONG_M` | 2500 |
| How much later it starts, seconds | `ROCK.ALONG_S` | 0.6 |
| How much later a lump may start, seconds | `ROCK.LUMP_S` | 0.35 |
| The lumps' waves along the span, radians a metre | `ROCK.LUMP.ALONG` | 0.021 |
| How far those bend across it, radians | `ROCK.LUMP.BEND` | 1.3 |
| How often they do, radians a metre | `ROCK.LUMP.BENDS` | 0.013 |
| The lumps' waves across the span, radians a metre | `ROCK.LUMP.ACROSS` | 0.031 |
| How far those lean along it, radians a metre | `ROCK.LUMP.SKEW` | 0.007 |
| How far ahead of the rock its paint goes over, seconds | `ROCK.PAINT_AHEAD_S` | 0.1 |
| How far what stands on the rock is buried, of what is still to come | `ROCK.BURIES` | 0.29 |

`packages/frontend/test/archFall.test.ts` holds the table to the constants, the stones to the
bounds above, and the ground the fall ends on to the one a cut gives, to the bit.

### The dust of the fall

*Accepted as built by the owner on 28 December 2026
([#2429](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2429)), on
[the named GPU's frames](screenshots/issue-2429/gpu/README.md), where gate 6 passes at 3.40 ms
of 8. How it was built and picked is in [issue-2429](screenshots/issue-2429/README.md).*

The arch falling is the prologue's biggest moment, and nobody could see the cloud §8 first gave
it. Its motes were a tenth as bright as silt, and rose at most 30 m from the arch's foot, where
the court's floor is drawn 25 m above that foot. So on 27 December 2026 the owner asked for a
cloud to see, and picked from three mock-ups on Look Calls. **Dust that rolls out**
from the wall's foot shows the force, and leaves the arch's place empty. **Dust that hangs** in
the arch's outline shows what fell, and stays where it was. **Both** is taken: it hangs for a
moment where the arch stood, then rolls out over the flight. The first cloud went on 30 December
([#2432](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2432)).

- **It is matter, and shows by the light on it**, as a chimney's breath does
  ([art-direction.md](art-direction.md#the-vents-at-work)). The Lid's glow falls on it at its
  depth, and each puff sends a small share on in the silt's colour. §8's cap of a tenth on the
  sift is for
  motes drawn at a level of their own, which no light reaches. The dust has no such level: it
  is as bright as the light on it makes it.
- **Nothing else lights it.** The arch's lamps went out with the arch, and a growth's glow is
  already drawn in the water it hangs in. No searchlight stands in it either: the flight
  under way is too quiet to throw one, and no tender is let go before 11:20, when the dust is
  down. An escort told to dive throws one for about a second, which crosses the dust and
  does not light it.
- **Half of it hangs, then comes down.** It fills the arch's outline from the foot in 2.5 s,
  the higher a puff hangs the later it forms, and each comes down from then by four fifths of
  its height. The owner took that on Look Calls, 27 December 2026, as the mock-up had it, over
  filling the outline at once (recommended, since the arch was gone in the frame of the change
  then) or in 1.5 s ([the three](screenshots/issue-2429/README.md#how-it-starts)).
- **Half of it rolls out.** It leaves the wall's foot 1.2 to 3.7 s after the change, fast and
  slowing, up to 300 m out, low over the floor and over the four escorts. A puff of either half
  comes up to its whole light in 0.8 s.
- **It hides nothing.** It only adds light, and every mark, ring and lamp is drawn after it.
- **It has no edge.** A puff is a soft ball, and a pixel takes what stands of it in front of
  the world. So the dust thins to nothing where it meets the floor, the wall or a hull.
- **It answers the received ground change and nothing else**, as §8 has it for the collapse.
  A reload raises none, reduced motion raises none, and what a match does moves no puff. The
  acoustic veil drains it as it drains the steam.

It is one draw into the scatter pass, at a quarter of the frame's pixels, for 20.5 s in a
mission. What it costs is the pixels it covers, most with the camera in it: 1.0 ms there on
the named GPU.

Its numbers are SPEC. Heights are drawn metres, 0.22 of depth's, over the arch's foot, and a
place is a puff's heart. Of a pair, a puff's own is by chance between the two, but for the
radius, which opens from the first to the second.

| What | In `HIGH_GRAPHICS.FALL_DUST` | Value |
| --- | --- | --- |
| Puffs, half of each kind | `PUFFS` | 384 |
| Share of the light on a puff that it sends to the eye through its heart | `ALBEDO` | 0.045 |
| How far up a puff looks for that light, 1 being level ground | `FACING` | 0.7 |
| A puff's own size, of the radius given below | `SPREAD` | 0.6, 1.4 |
| How long a puff takes to come up to its whole light, seconds | `SHOWS_S` | 0.8 |
| How far to either side of straight out from the wall it goes, degrees | `TURN_DEG` | 31.5 |
| Hanging: how much of the arch's length it stands along | `HANG.ALONG` | 1.05 |
| How high it stands at the crown, metres | `HANG.TOP_M` | 290 |
| What the outline keeps of that at the piers | `HANG.PIER` | 0.35 |
| The power it falls away by between the two | `HANG.CURVE` | 1.6 |
| Share of its height a puff loses | `HANG.SUNK` | 0.8 |
| How far out it drifts, metres | `HANG.OUT_M` | 12, 80 |
| A puff's radius at first and at last, metres | `HANG.RADIUS_M` | 55, 100 |
| How long after the change the last one forms, seconds | `HANG.LAG_S` | 2.5 |
| How much of that wait is luck, the rest being its height | `HANG.CHANCE` | 0.35 |
| How long a puff is on its way, seconds | `HANG.LIFE_S` | 12.6, 18 |
| Rolling: how much of the arch's length it leaves from | `ROLL.ALONG` | 1.1 |
| How high it starts at most, metres | `ROLL.FROM_M` | 10 |
| How far it climbs, metres | `ROLL.RISE_M` | 15, 75 |
| How far out it goes, metres | `ROLL.OUT_M` | 45, 300 |
| A puff's radius at first and at last, metres | `ROLL.RADIUS_M` | 30, 90 |
| How long after the change the first and the last leave, seconds | `ROLL.LAG_S` | 1.2, 3.7 |
| How long a puff is on its way, seconds | `ROLL.LIFE_S` | 9.8, 14 |

`packages/frontend/test/fallDust.test.ts` holds the table to the constants, the dust to the
bounds above, and the light of a pixel to the sum along its sight line.

## Related

- [Existing Sorrowgate visual slice](visual-reboot.md)
- [Sorrowgate mission](mission-sorrowgate.md)
- [Habitat art](habitats-art-brief.md)
- [Art direction](art-direction.md)
- [Graphics standards](graphics-standards.md)
- [World light and prop tokens](style-neon-noir.md)
- [How a map is written](maps.md#how-a-map-is-written)
- [The placed world and its baseline](world-map.md)
- [Environment asset pipeline](asset-prompts-3d.md#block-4--environment-props-no-faction-no-sig)
- [Map visual hierarchy](map-visuals.md)
- [UI and accessibility](ui-ux.md)
- [Glossary](glossary.md)
