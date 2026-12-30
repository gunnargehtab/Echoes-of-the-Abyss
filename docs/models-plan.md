# Models — Phase 4 of the Script-Built Fleet

> Nineteen hulls and one structure had a stat block, a doctrine, a length, a prompt block
> and no model. This was the plan for building them: one script each under
> `tools/hull-models/`, composing its navy's shape vocabulary, run to produce the GLB, and
> through `hull-intake` and the gates exactly as every approved model went.

**Glossary:** See [Glossary](glossary.md) for SIG, PF, HYD, PR and Resolution Tier.

**Status:** done — the transports (#783), the scouts (#784), the ordnance hulls (#785), the
siege hulls (#786), the line hulls and the anchor (#787) and the Bio-Reactor (#788) are all
built. Every one of the 36 unit kinds then had a model. The carrier wave (#838) added eight
more on the procedural bake, and #840 built them on the same path (§5, "The carriers"), so
all 44 have a model again: each takes its plan outline from its GLB and `HAND_DRAWN_OUTLINE`
in `silhouettes.ts` is empty. With #788 every one of the eleven structure kinds has one too,
and nothing in the roster bakes procedurally any more. The
tracking issue is #540, Phase 4, and its six boxes are filed as issues #783 (the
transports), #784 (the scouts), #785 (the ordnance hulls), #786 (the siege hulls), #787 (the
line hulls and the anchor) and #788 (the Bio-Reactor). Every figure below is read from the
working tree at `19ac7f9`; where it is a stat, [units.md](units.md) and
`packages/shared/src/units.ts` are canonical and this document only repeats them.

---

## 1. Where the models stand

Phases 1 to 3 of #540 are done: every modelled hull and structure is script-built, 63
models, and `npm run check:models` holds each script to its committed GLB. What Phase 4
built is the half [roster-plan.md](roster-plan.md) §2 deliberately let lag — *"a wave does
not wait for its models"* — which was nineteen of the 36 unit kinds and one of the eleven
structure kinds. Each baked through the procedural fallback that
[graphics-standards.md](graphics-standards.md) gate 1 sanctions, and each therefore rendered
on the chart as a hand-drawn outline and in the conn view as a recoloured sprite. The
sections below are written as the plan was written, in the present tense of that state.

Every one of the nineteen already carries the whole of a hull except its shape:

| already there | where |
| --- | --- |
| stat block, doctrine, price | [units.md](units.md); `UNIT_STATS` in `packages/shared/src/units.ts` |
| design length | `UNIT_STATS.hullLengthM`, which `HULL_LENGTH_M` in `silhouettes.ts` now reads |
| plan outline, hand-drawn | `HAND_DRAWN_OUTLINE` in `packages/frontend/src/game/silhouettes.ts` |
| plate class | `hullTextures.ts` |
| roster slug | `rosterModels.ts`; the conn view finds `<slug>-<navy>.glb` by filename |
| `UNIT —` block | [asset-prompts-3d.md](asset-prompts-3d.md), one subsection a wave |

What is missing is the model, and — for the outline — a generated entry once there is one.
The Bio-Reactor is the exception in the other direction: it has its stats and its slot in
the client's fallbacks, and no `STRUCTURE —` block at all.

## 2. What one built hull touches

The touch list, from the code as it stands — the model half of
[roster-plan.md](roster-plan.md) §5, which stopped at *"allowed to lag"*.

**Required, or it does not exist.** A script at `tools/hull-models/hulls/<slug>.mjs`,
composing `factions/<navy>.mjs` and `kit.mjs`, run to write
`docs/concept-art/models/<slug>-<navy>.glb`, metre-true at the design length, bow on +X and
port on −z (#642), every material citing its palette token through `hex()`. The
`hull-intake` bake at that length, warning-free, and the kit's `lightAudit` clean. A `UNITS`
row in `tools/hull-maps/models.mjs` — `slug`, `model`, `lengthM`, `sig` — then
`node tools/hull-maps/build.mjs <slug>` (no slug bakes every model), which writes the hull's
maps (its `PASSES`) into `packages/frontend/src/assets/hulls/maps/` and rewrites
`hullOutlines.generated.ts` and the roster sheet. One import a map and the `KIND_MAP_URL`
entry in `hullMaps.ts`. The kind's entry deleted from `HAND_DRAWN_OUTLINE`, which the type makes a compile error to
leave. `npm run check:models` green, which now covers the new script.

**Already there.** The design length, the plate class, the roster slug and the block. None
of these is Phase 4's to write, and the block is Phase 4's to *amend*: where the script has
to depart from it, the block changes in the same pull request, by the same author, because
the prose is canonical and nothing in CI compares a paragraph to a scene graph (#540). The
script's header says what it did that the block does not.

**Required to be judged.** The `hull-designer` agent builds; the `hull-reviewer` agent
judges, a separate agent on a separate model, because a generator that also grades itself
is not a gate (#540, [graphics-standards.md](graphics-standards.md) §2). Review frames go
under `docs/screenshots/issue-540/` as `<issue>-<group>-maps-before-after.png` beside the
conn-view frames, as every Phase 3 port left them. `npm run gates` is the finish line.

**Needs no work.** The wire, the audio, the tests and the balance harness all read the
roster rather than list it. A model changes nothing a number can see.

**A structure differs in three places.** Scale is held on the footprint diameter
(`lengthM` is 2 × `radiusM`), no outline is generated because a structure renders from its
map, and the maps bake at 1.5 px/m into `packages/frontend/src/assets/structures/maps/`
with the wiring in `structureMaps.ts` and `rosterModels.ts`'s `STRUCTURE_SLUG`.

## 3. Rules that bind every model here

### 3.1 Built, not generated

[asset-prompts-3d.md](asset-prompts-3d.md) rule 3 branches Generated and Built, and Phase 4
takes the built path. A new hull built this way is a series break like any other; there is
no picker, so no series reference gates it, and it answers to its block and to the
round-trip check. The gates are unchanged and stay adversarial to whoever authored the
model.

### 3.2 One glow factor

The pipeline draws one lighting state. The chart bakes the model as it is and calibrates
its total emissive energy onto E(SIG) = 0.45 · e^(SIG/14) from the model table's `sig`; the
conn view then scales every lamp from that resting strength by one factor, E(live) /
E(rest), held inside `glow.ts`'s `GLOW_FACTOR_MIN` and `GLOW_FACTOR_MAX`, in `applyLiveGlow`. A lamp whose resting strength would put its brightest channel
past white rests at white instead, along its faction hue (gate 3's lamp core, #1021). The
intake calibration searches a gain between ×1/64 and ×64 and stops there — past ×64 the
light geometry is what is wrong, not its intensity. From this, five consequences, and #775
is the case that settled them on the Responsory:

1. **The resting clause is what the model lights.** Every `UNIT —` block ends with a
   lighting clause in bands: at rest, under way, sometimes working. The model's lamps are
   the first band's.
2. **A part the block lights only in a later band is clad, not lit.** It is built — it is
   a part — and it carries the lamp material family's *unlit* finish. A lamp dark at rest
   is a lamp this pipeline never shows, so lighting it would contradict the block's rest
   clause for nothing. A light the block names among its lights and never among its parts
   (the Responsory's spine thread) is not built at all.
3. **A transient is not modelled.** A muzzle door flooding for the instant of a launch, a
   drum flooding for a ping, a lip flaring: none of these is a lamp.
4. **A part the block calls dark carries no lamp.** The Weaver's pods, the Thurible's
   cells, the Blight's sac, the Tocsin's prism.
5. **Every hull needs one unoccluded upward emitter.** The chart is straight down, so a
   light budget that is all vertical faces reads as unlit where the player reads loudness
   ([asset-prompts-3d.md](asset-prompts-3d.md), "Glow encodes loudness").

The three-band blocks — the siege hulls and the Bower — are therefore drawn at their
resting band, and the working brightness is the same lamps scaled: the Furnace cutting is
E(75) / E(40), twelve times its resting light on the curve and `GLOW_FACTOR_MAX` as drawn, on
the lamps it has at rest. If the working
state should be *drawn* — the burner heads, the Tocsin's rail and spine, the Lure's fan
ribs, the Bower's stalk tips — that is a second emissive channel keyed to posture, a
pipeline change, and outside this plan and every shape issue. A resting lamp on a part the
block lights only working is a decision: a sentence in the script header saying why the
block's silence licenses it, and the reviewer's agreement.

The quiet end has its own trap. Thirteen of the nineteen bake under E(15): the Drifter at
E(4) = 0.60 is the quietest of them. Few, small lamps, so the bake can dim onto
the target without touching its ×1/64 floor. The Caisson, at E(64) = 43.5, has the
opposite problem and needs its lit upward area large.

### 3.3 The Order's figures are cone figures

Every Order hull's SIG is a cone figure ([units.md](units.md), each block), and the model
table bakes the compass average — 0.45 of it, one quarter at 1.00, two at 0.35, one at 0.10
([systems-echo.md](systems-echo.md) §8) — as the Clarion's row bakes 27.9 against a listed
62. So the Antiphon's idle 12 bakes at 5.4, the Herald's 14 at 6.3, the Lance's 20 at 9,
the Tocsin's 22 at 9.9; after Phase 4, the Offertory's 18 at 8.1 and the Versicle's 20 at 9.
The light is *placed* forward, where the cone is loud, as the
Clarion's and Responsory's rows already say.

### 3.4 Four kinds were written without a lock

The Verger, the Acolyte, the Thurible and the Lure were written as the Directorate's and
faction-locked by nothing but their Biomass price — the Chorister's rule. So they took the
Chorister's model rule too: one canonical Directorate model, `<slug>-directorate.glb`, on
the kind's `UNITS` row, and in the conn view the runtime resolves `<slug>-<faction>.glb`.
The other three navies' variants landed in #1438 (the Verger), #1439 (the Acolyte), #1440
(the Thurible) and #1441 (the Lure), as #649's did for the Chorister.

Since #1582 the four carry `faction` and only the Directorate builds them ([units.md](units.md),
design notes). Their twelve other-navy variants stay on disk, with their scripts, maps and
outlines, and nothing loads them: the texture preload and every yard ask `unitAvailableTo`
first. Whether to delete them is a follow-up, kept apart so the lock stays one small diff.

### 3.5 Built in a state

Ten of the nineteen are a state made into geometry, and the model is built in that state,
because the model is the track an enemy sees and the state is what the hull is
for. The Glider with its drive cut and its wings spread; the Herald with the cone's mouth
open; the Acolyte with its limbs planted; the Furnace with its ladders run out; the Blight
with its husk open and the arm presented; the Lure with its fan spread and the plectrum
raised; the Tocsin braced, blades out and locked; the Bower grown out. The Broadside and
the Lance are a cycle made into geometry and are built loaded — doors shut, torpedo in the
rail — because a spent one is the same hull with its doors open. The four carriers (§5)
are built with their decks empty: a craft aboard is the deck's count and not an entity, so
one modelled aboard would be drawn twice whenever the flight is out.

### 3.6 Plans that are not mirrored

The Glider's wing was to starboard and its trim vane to port until #2028 gave it a pair of
wings at one station, the starboard the longer by its tip ([factions.md](factions.md)
"Silhouette law"); the Reed's leaves alternate, starboard at the forward node and port at the after; the Acolyte's and Thurible's
photophores and the Thurible's spines repeat on neither side, except in the Order's variants,
which take the Hadron FACTION block's symmetry over the kind's (`chorister-`, `verger-`,
`acolyte-`, `thurible-` and `lure-hadron.glb`). These compose one side at a time — each part placed at its own signed z, port negative (#642), as the Drifter's bays
are and as the Reed's leaves and the Acolyte's limbs are (#784; since #2066 its hips pair
across the keel, each limb still an entry at its own side, and only its lit knees alternate) — and never as one part
mirrored across the keel. The kit's `bothSides` mirrors nothing itself: it calls a builder once
a side, starboard first, and a pair is as equal as what the builder is handed for each. A
Commune pair with one fin the larger goes through `finPair`, which calls `leafFin` a side
that way and hands the smaller side the larger's leaf at a ratio of it or, on the Glider,
the Commune's Abyssal Submersible, its Chorister and both pairs of the Commune's Lure's fan, the same leaf less a tip
drawn out aft (#2028). That Lure's plectrum is no limb: it is one hooked thorn grown on the
crown abaft the bladder's dome, rooted a metre to port of the keel line and bent across over the
file, with no partner across the keel and nothing outboard of the shell, where the kind's block
has a jointed limb with its knee outboard. That Lure builds no third pair of fins for the block's
limb rank, which is its script's choice: the measure counts a limb where a part stands 4 m clear of
the body and reads two a side on it, the four blades, so a third pair standing 4 m clear would read
three a side, the Directorate's "rank of at least three limbs down each flank, each standing at
least 4 m clear of the body" ([factions.md](factions.md)), and a pair that does not stand clear
draws no fin in plan. The Commune's Thurible carries its rack in an unequal
pair too, two `stalkedPod` calls at one station with the starboard pod a cell and 6 m the
longer, and its cells at a pitch of their own in each pod; it rings its body five times for the
block's five plates behind the head shield, and drops the rim spines the block then gave. The Commune's
Acolyte, which grows the six limbs its block then gave as one pair of pads, goes through `padPair`: the
same round pad a side, with a drip tip grown out of the larger's round end, so that the
larger's outline holds the smaller's mirror image (173.4 m² against 161.5 in plan, 0.02 m² of
the smaller outside it on a 5 cm grid), and a knee photophore at its own share of each
petiole. The kit's `flank` is the Z-long ports' pair placement and an
X-long built hull has no use for it. `outlines.mjs` cuts each station's port and starboard
extremes independently, so an asymmetric plan generates as drawn.

### 3.7 Vocabulary lives in the module

Anything a script cannot reach with its navy's existing builders belongs in
`factions/<navy>.mjs`, or in `kit.mjs` when two navies would share it to the centimetre
(#608, as #652 refined it), and never inlined in one hull. §4 names the builders each hull
starts from and the ones it will need; the names are a starting point, and the module is
where they land.

## 4. The six boxes

Ordered as #540 orders them. The boxes do not depend on each other — all four faction
modules exist — so within a box one `hull-designer` a navy builds in parallel and one
`hull-reviewer` a navy judges after, as #649 and #652 ran, and each box is one pull
request pushed in instalments.

### The transports — #783

[asset-prompts-3d.md](asset-prompts-3d.md) "The transports"; wave 1, #501. Volume: a hold
with a drive, sized to its berths. None carries a weapon.

| hull | navy | length | bake SIG | model |
| --- | --- | ---: | ---: | --- |
| Freighter | Consortium | 160 m | 30 | `freighter-bathyarch.glb` |
| Drifter | Commune | 62 m | 4 | `drifter-pelagia.glb` |
| Verger | Directorate | 100 m | 14 | `verger-directorate.glb` |
| Antiphon | Knights | 110 m | 5.4 | `antiphon-hadron.glb` |

- **Freighter.** From `bathyarch`, as #2030 redrew it a submarine: `chinedHull`, a hold
  gallery a side (`flankSlabs`) with two `holdDoors` in pockets in its face, a `casing` with
  a `cargoHatch` under two `deckGantries`, a `sail` and two stacks aft, `keelTanks`, and four
  shrouded screws abaft a skeg, each ring on two stays to it (`skegScrews`). Resting lamps:
  the hold-door seams, the sail's ports and a bow mark; the doors-open floodlight is a
  transient.
- **Drifter.** `podBody`, `growthRings`, `cargoLobes` as the two swelling bays under
  `bayValves` shut like a bivalve, the membrane showing at their lips (`bayLips`, #2028), one
  muscle-drive fluke, one pair of leaf trim vanes at one station (#2028). Resting lamps: one
  faint seam a bay, brightening as it opens, and one bow mark. The quietest of the
  nineteen.
- **Verger.** `lappedShell`: a head plate, four bay plates with a waist at each of the three
  joins between them and a stern plate drawn down to the drive, their bellies as deep as their
  crowns are tall at the lip, and the three after bay plates holding part of that depth
  forward (`trough`, new with #2270). A short `rostrum` on the keel with an `antenna` either
  side of it, the port one the hydrophone comb (`antenna`'s `comb`, new with #2027) and the
  starboard a bare feeler; `listeningDome` forward; a rank of `limbs` down each flank, paired
  across the keel, one pair to a bay plate and standing clear of the shell; `ballastTanks`
  flanking a heavy `keel`, its fore end raked (`rake`, new with #2270). New with the first
  model: four cohort bays in the belly behind `pressureHatches`, one a bay plate and
  alternating sides, each a collar standing 3 m out of the flank, and one `ductedDrive`.
  Resting lamps: low and cold at the hatch rims and at a boss on the dome's crown, and four
  photophore marks on the plates; the bays' glow is a state. Redrawn to the silhouette law in #2027, and in lapped plates in #2270; no
  lock when written (§3.4).
- **Antiphon.** `bladeBody` in the Clarion's family, `wings` swept as guards, `drive` in the
  spine, `navMarkPair`. New: a three-bay landing deck across the back, its bays let into it, with `deckRing`
  around it as the grant made visible. Resting lamps: from the bow back, dark astern; the
  ring is cold at rest as the Responsory's rings are, and flares only when the deck opens.

### The scouts — #784

"The scouts"; wave 2, #506. The sensor argument: how this navy finds things.

| hull | navy | length | bake SIG | built | model |
| --- | --- | ---: | ---: | --- | --- |
| Beacon | Consortium | 70 m | 30 | — | `beacon-bathyarch.glb` |
| Glider | Commune | 55 m | 8 | drive cut, wings spread | `glider-pelagia.glb` |
| Acolyte | Directorate | 58 m | 10 | limbs planted | `acolyte-directorate.glb` |
| Herald | Knights | 65 m | 6.3 | mouth open | `herald-hadron.glb` |

- **Beacon.** From `bathyarch`, as #2030 redrew it a submarine: `pressureHull`, a stout
  cylinder closed by a dished head at each end, a short `sail`, a ballast tank under each
  bilge (`keelTanks`), four `sternFins` and one `shroudedScrew` abaft the after head,
  `shellPlates` and `shellRivets` patchworked older-under-newer. New with the first model
  (#784), and rebuilt round a saddle in #2030: `transducerDrum`, the drum athwartships
  amidships, carried high between two bolted cheeks let into the crown — a banded cylinder
  bigger round than the hull, its dished heads 4 m clear of each flank, hoop flanges, a
  dogged inspection hatch, a stub lamp mast over it. Resting lamps: dim amber running
  lights along the crown's shoulders, an orb at the mast's head and a lit hoop round each end of the drum; the ping
  flood is a transient.
- **Glider.** `podBody` on the centreline; two broad wings swept aft from one station, one off
  each flank on a narrow stalk, the starboard the longer by a tip drawn out aft (`finPair`
  `drawn`, #2028) — each a
  leaf with growth rings across its blade and a stiffening vein along its leading edge —
  and the muscle-drive tail folded flat along the stem. Resting lamps: navigation marks and
  the wing veins barely showing; the tail's veins light only while the drive turns and are
  clad.
- **Acolyte.** A nose plate and three squat plates behind it (`lappedShell`), wider in limb
  than shell, a waist at each of the three joins; eight
  hydrophone limbs walked out and planted (`plantedLimbs`), paired across the keel: a fore
  pair rooted in the nose plate and planted ahead of the head either side of a short
  `rostrum`, the port one's hydrophone the great ear, and a rank of three down each flank,
  raked ahead, square and astern; `telson`, `listeningDome` sunk low into the middle
  plate. Resting lamps: a photophore on every other limb's knee, the one joint clear of
  the shell, alternating sides so that none answers another across the keel. Redrawn to the
  silhouette law in #2066, from six limbs in a hexapod's tripod stance with every knee lit,
  and in lapped plates in #2270, its nose collar a fourth plate;
  no lock when written (§3.4).
- **Herald.** A short bilaterally symmetric `bladeBody`, widest just abaft the fork, drawn
  aft to a flat transom with the `drive` prism in the spine; no `wings`, no `canards`. New:
  the forked bow, two crystal-edged tines with the emitter crystal standing in the throat as
  one whole lamp — the Cantus's apex idiom, not `bowPrism`'s alloy point and not the gun
  hulls' `bowArray` — and a transom closing the lathe. Resting lamps: the throat crystal and
  one stern mark; the tines' inner edges light only under way and are clad.

### The ordnance hulls — #785

"The ordnance hulls"; wave 3, #507. What it carries and how much: the count has to read.

| hull | navy | length | bake SIG | model |
| --- | --- | ---: | ---: | --- |
| Broadside | Consortium | 120 m | 42 | `broadside-bathyarch.glb` |
| Weaver | Commune | 70 m | 12 | `weaver-pelagia.glb` |
| Thurible | Directorate | 105 m | 16 | `thurible-directorate.glb` |
| Lance | Knights | 95 m | 9 | `lance-hadron.glb` |

- **Broadside.** A `chinedHull` 32 m in beam, a quarter of its length, its forward tenth
  drawn in to a 12 m bow face under a `bowPlate`, and no ram: #2030 redrew it as a
  submarine. A `sail` aft, a crew hatch forward (`deckHatches`), `keelTanks` inside the
  plan, `skegScrews` with two shrouded screws, patchwork plate (`beamPlates`,
  `deckPlates`). `tubeCasings`, written for this hull: four casings outside the hull,
  two a side in tandem, each toed 7° outboard and carried on two saddles with open water
  under the rest of it, a hinged muzzle door forward and a dogged breech door aft with a
  lit hoop ahead of it. Built loaded. Resting lamps: the hoop at each breech door (the
  chart's light), the sail's ports, two vent gratings on the stern's crown
  (`seatedLamps`) and a bow lamp; the muzzle floods are transients.
- **Weaver.** `stem` with `growthRings`, its tip a `podBody` in the stem's chitin (#2133),
  lathed on from the stem's last station to the bow, three `decoyPods` in a row down the aft
  two thirds — the Sower's bladder orb at one size, centred on the stem so it threads
  them — the aftmost in an open `layPort` in the tail (new: the stem's skin flared into a
  cup, a ridge lip, the sheath peeled back in sepals), a muscle-drive `driveFluke` hinged
  on a `tailKnuckle` under the lip so the mouth astern stays clear, one pair of leaf trim
  vanes at one station forward, starboard the larger (`finPair`, #2067). Not `mineSacs`
  and not tubes: each pod is a whole bladder that leaves the hull. Resting lamps:
  navigation marks; the stem vein is under way only and clad; the pods carry no lamp.
- **Thurible.** `rostrum` on the keel with a `claw` either side of it, the port one the
  crusher (`clawReach`); a crescent head shield, this hull's alone (`crescentShield`), and five
  lapped plates behind it, each narrower than the one ahead and flaring to a lip over the one
  astern, its after corners drawn out to points (`lappedShell` and `lappedPlates`, new with
  #2268); a telson spike and a spine on each lip's crest (`spineRank`), `eyes`, one `spineGun`
  off the centreline ahead of the rack, a rank of `limbs` down each flank, paired across the
  keel and standing clear of the shell, a ribbed pressure `keel`. `chargeRack`, new with the
  first model: the cells let into the back, open-topped in two ranks, round wells with hinged
  lids standing open upward. Resting lamps: `photophores` on the plates, the dome and the
  shield's brim, asymmetric, each laid on one plate's own facet; the cells carry no lamp.
  Redrawn to the silhouette law in #2027, and in lapped plates in #2268; no lock when written.
- **Lance.** Bilaterally symmetric: a spike, a crossguard and a grip. The spike, an open
  faceted rail the length of the forward third (`spike`, new) with the one torpedo (a
  capsule, the `magazine` pods' idiom, drawn by `spike`) lying in it and its nose in a
  crystal muzzle collar as the bow. The crossguard, two crystal-edged guard blades
  amidships opened to a right angle, leading edges at 45° to the keel (`wings`, re-angled,
  the edge in the unlit finish through `edge.mat`). The grip, a narrow ground `bladeBody`
  aft to a flat transom with the `drive` prism; no `canards`, nothing astern. Built loaded.
  Resting lamps: the collar crystal and one stern mark; the guard edges and the rail light
  under way and are clad.

### The siege hulls — #786

"The siege hulls"; wave 4, #508. What it does to a wall. Three bands in every block but
the Blight's, and §3.2 says which one the model lights.

| hull | navy | length | bake SIG | built | model |
| --- | --- | ---: | ---: | --- | --- |
| Furnace | Consortium | 115 m | 40 | ladders run out | `furnace-bathyarch.glb` |
| Blight | Commune | 80 m | 10 | husk open, arm presented | `blight-pelagia.glb` |
| Lure | Directorate | 100 m | 14 | fan spread, plectrum raised | `lure-directorate.glb` |
| Tocsin | Knights | 105 m | 9.9 | braced, blades locked | `tocsin-hadron.glb` |

- **Furnace.** From `bathyarch`, as #2030 redrew it a submarine: `chinedHull`, a box
  pressure hull a fifth as broad as it is long, its bow cut square four fifths of the way
  along the length. The gas plant is outside it: `gasBanks`, new, a rack on each bow
  quarter standing the height of the flank and 5 m off it, an end plate at each end, twelve
  banded flasks lying athwartships in two tiers of six with their dished heads outboard,
  the plant's lamp housings on the outboard top rail and a hazard band proud of the forward
  end plate, on `deckKnees` off the lower shoulder. `gasManifold` is the header across the
  crown between the banks, on two posts, with a feed pipe from each end down to its bank
  and a valve wheel to each ladder. `cutterGantry`, the boxed frame on the bow, its legs on
  the shoulders inside the banks, with a guide sill at each station, a keeper over every
  ladder and the bow floods on the forward beam; `cutterLadders`, the three lattice booms
  run out through it — four chords, the kit's `strut` as lacing on each side face and
  across the top, a strip along the top, a hood of top plate and two cheeks over a nozzle
  at each tip, two gas lines strapped along each with feed drops onto the header at the
  heel — one on the keel and one either side, each drawn at its own z and all three inside
  the hull's beam. Abaft the banks a pump `casing` with a `riser` and two pipe runs forward
  to the header (`keelPipes`), a `sail`, a ballast tank under each bilge (`keelTanks`) and
  `skegScrews`; the flanks carry plate and nothing else. Resting lamps: the banks' rail
  housings, the sail's ports, the stern vents, the bow lamp. The burner nozzles, the bow
  floods, the ladder strips and the manifold strip light only cutting and are clad in
  `amber_lamp_unlit` (§3.2 rule 2).
- **Blight.** `podBody` with `growthRings`, widest a little forward of amidships and never
  wider at the bow than at the waist, the nose shut blunt inside the cleft; the spore sac is
  `bladder` in the `spore_pod` finish, given a `name` and a `z` for it, sunk into the back
  amidships as a paler dome, ringless; one pair of leaf trim vanes at one station forward,
  starboard the larger (`finPair`, #2067); `driveFluke` off the peduncle. New: `huskLobes`, the
  husk parted at the bow into two rounded lobes, each its own lathe at its own signed z with
  its aft stations buried in the nose and curled outboard in the geometry rather than yawed
  (`curlOutboard` — bent, not splayed, which is what keeps it from a fork); and `seedingArm`
  standing in the cleft — a root knuckle half-sunk in the nose's crown, a stem up and forward
  to an elbow, folded back to a wrist, and the pale sac head there under a membrane hood open
  forward, the elbow four metres inside the lips. Curved everywhere; not a fork. Resting
  lamps: `navMarks`, two; the stem vein runs from the arm's root to the sac's rim, is under
  way only and clad (`sweptVein` in `bio_vein_unlit`); the sac's dome, the head and the hood
  carry no lamp; nothing brightens when it seeds, by design.
- **Lure.** A slender `rostrum` on the keel with an `antenna` either side of it, the port
  one the longer (new with #2027); three tergites and a jointed abdomen of four plates, all
  seven lapped (`lappedShell` in one call), six joins, three of them waists the measure
  counts, the abdomen's last plate the fan's root; `eyes`, `bladderDome`
  forward of the fan — a step darker than its plate, no lamp — a spine on the crest of each
  plate but the file's (`spineRank`), a rank of `limbs` down each flank, paired
  across the keel and standing clear of the shell, `rimSpines` at different stations a side
  on the three plates astern of them, a ribbed pressure `keel`. New with the first model:
  `soundingFan`, five chitin plates opened wide astern — the telson a plate on the keel
  line and two squared paddles a side yawed out about it, a rib in the unlit finish down
  each; `fileRidge`, one saw-toothed fin down the abdomen's longest plate, off the keel line;
  `plectrumLimb`, one jointed limb raised from the port flank, its knee
  outboard of the shell, a flat pick aimed at the file. Resting lamps: `photophores` on
  the shell's shoulders, asymmetric, each laid on its plate's own facet; the tergite-edge
  rows (`rimPhotophores` in `biolight_unlit`, a row a carapace plate along its rim) and
  the fan ribs are clad. Redrawn to the silhouette law in #2027, and in lapped plates in #2271;
  no lock when written.
- **Tocsin.** A bell on its side, crown forward (`bell`, new): two six-facet lathes pressed
  flat and sharing a ring at the shoulders — the skirt in three straight runs since #2068, a
  slender waist, a sound-bow and a rim band out to a lip astern that is the widest beam on
  any Order hull, each run steeper than the one ahead of it, the lip cut to a shallow V
  between its corners (`notch`), its mouth a bore to a bulkhead, the crown a faceted cone —
  four seams on the crown's shoulder ridges, and the crystal spine swept down the crown
  ridge from the breech to the V's point (kit.mjs `sweep`; `spineInlay` is a lathe at one
  height and this back rises 5.1 m). The barrel (`emitterRail`, new — `railGun`'s register,
  not its frame): a flat four-facet spar on the centreline for a third of the length, the
  rail let into its top, a breech collar where it leaves the crown, and the Lance's crystal
  muzzle collar as the bow. Brace blades at the lip's two corners (`braceBlades`, new), each
  hinged along the flank's last segment and turned down about it, a pin in the hinge and a
  cold crystal strip on the forward edge; the `drive` prism dark in the mouth, its after 3 m
  showing in the V from above, its mark laid to the ridge's slope (`mark.pitch`). No
  `wings`, no `canards`, no fin. Built braced. Resting lamps: the collar crystal and one
  stern mark; the rail, the crown seams, the spine and the prism light in later bands and
  are clad.

### The line hulls, and the anchor — #787

"The line hulls, and the anchor"; wave 5, #509. Whose Corvette this is.

| hull | navy | length | bake SIG | built | model |
| --- | --- | ---: | ---: | --- | --- |
| Caisson | Consortium | 90 m | 64 | — | `caisson-bathyarch.glb` |
| Reed | Commune | 70 m | 12 | — | `reed-pelagia.glb` |
| Bower | Commune | 105 m | 10 | grown out | `bower-pelagia.glb` |

- **Caisson.** From `bathyarch`, as #2030 redrew it a submarine: `pressureHull`, the
  Corvette's cylinder a size up, closed aft by a stern cone, its ring frames bare along the
  after two thirds; four `sternFins` and one open screw abaft the cone (`shroudedScrew` with
  no shroud). The caisson is `caissonBox` bolted round the forward third, 4.5 m off the skin
  a side: a chamfered box of plate with the cylinder's back standing through its crown, two
  plate courses on it, a bolted flange across its after face as the shoulder, a blunt plough
  bow with a stem plate down its face, and the Corvette's two tubes let into that face either
  side of the stem with hinged muzzle doors (`bowTubes`). On the cylinder's crown abaft the
  shoulder the plant: `machineryCasing`, narrower than the hull, with two `stack`s abreast
  on its roof and a raked hood of louvres down each side with no shutters; a short `sail`
  abaft it, a ballast tank under each bilge (`keelTanks`). No baffle, shroud or cowl.
  Resting lamps are the only lamps: louvres brightest, stacks lit at the throat, floods
  along the edges of the caisson's crown and across its shoulder, the sail's ports, the bow
  lamp; the muzzle doors flood only for a launch. Phase 4's brightest hull, and the one
  whose lit upward area has to be large.
- **Reed.** `stem` with a fine `nose`, `growthRings` at two nodes where the stem swells, one
  narrow leaf blade off each node swept aft — starboard at the forward node, port at the
  after, each through `leafWing` — and a muscle-drive fluke, narrow and deep on `standingFluke` as
  first built (#787) and flat and forked on `driveFluke` since #2067 amended the block. New: the Corvette's two
  hardpoints grown into the stem below the nose as hollow lipped nodes, one a side, the
  seed torpedoes inside. No wing, bulbs, sac or bloom. Resting lamps: navigation marks; the
  node-to-node vein is under way only and clad; the lips flare only for a launch.
- **Bower.** The Spore Veil's bed with a drive: a broad low `podBody`, an oval and the
  broadest hull the Commune has grown as one body, drawn down astern to a short tail stock; its edge
  eleven overlapping `lobe`s alternating a side at a time, no two alike in size or
  spacing and one grown out well past the rest; a blunt grown nose, a broad short fluke.
  Until #2028 rebuilt it to the silhouette law it was a `grownBody` table with nine
  lobes in an even rank. `gillOrgan` pairs along each flank with vent slits and a
  swaying rank of `sporeStalk`s standing off the back — the builders
  `structures/spore-veil-pelagia.mjs` already composes. New: the nursery, brood pouches
  showing through the shell as rows of paler nubs under the lobes along each flank. The haze
  is the cloud, drawn by the renderer around the hull and never on it: no fog geometry.
  Resting lamps: navigation marks; the breathing lines, stalk tips and brood nubs light
  under way or grown out and are clad by default (§3.2).

### The Bio-Reactor — #788

`StructureKind.BioReactor` arrived with #557 and is the one structure kind with no model:
`rosterModels.ts` gives it no slug, `structureTextures.ts` gives it the Refinery's siege
plating, and the chart bakes it procedurally. It also has no `STRUCTURE —` block, so the
order of work is the epic's: the block, then the scripts, then the row — in one pull request
by one author, because the block and the script are one author's work (#540).

| | figure | source |
| --- | --- | --- |
| footprint | 180 m (2 × `radiusM` 90) | `packages/shared/src/structures.ts` |
| SIG idle | 25, TUNABLE | `structures.ts` |
| SIG rendering | 50, SPEC | [systems-flora.md](systems-flora.md) §2 and §7 |
| ground | Kelp Forest only | `requiresBiome` |
| who | any navy | no `faction` field; §2 lets the Commune run one on its own bed |

**The block** is "(any faction)", in the Vent Tap's register: bolted to a bed rather than a
vent. A render vessel over the bed, intake arms drawing crop from the canopy around it, a
Biomass outflow, anchor feet into the holdfast. Its lighting clause is the Foundry's shape,
dim at rest and lit rendering — "SIG 25 idle, 50 rendering" — with §2's tell that a reactor
gone quiet is a stripped bed. It cites [systems-flora.md](systems-flora.md) for its figures;
[units.md](units.md) carries no Bio-Reactor block, as it carries none for the Vent Tap.

**Four scripts**, `tools/hull-models/structures/bio-reactor-<navy>.mjs`: one architecture
grown four ways (#652). A faction-neutral skeleton goes in `kit.mjs` only where the four
would share geometry to the centimetre — the footprint slab and the radial intake arms, a
`radialSeries` as `ventDrawArm` is — and the vessel and its head are each navy's module's: a
riveted tank, a grown bladder (the Commune's "algae reactors",
[factions.md](factions.md)), a carapace mound, a crystal-framed dome.

**Bake and wiring.** The canonical `STRUCTURES` row on the Consortium's model, as every
structure row is, plus three variant rows, at `sig: 25` — the idle figure, as the Foundry's
row bakes at its 25. Scale on the footprint diameter, no outline. Then `build.mjs`, the
`MAP_URL` and three `VARIANT_MAP_URL` entries in `structureMaps.ts`, and `'bio-reactor'`
in `STRUCTURE_SLUG`, whose Partial comment goes. The siege plating stays as the loading
fallback.

**Two decisions this records.** Bake at the idle 25 rather than the SPEC 50, because the
table's rule is the idle figure and no number moves. Four variants rather than one Commune
model, because `structures.ts` gives the kind no `faction`; if the design intent is one
navy's, that is a `structures.ts` change first and outside the shape issue.

**Built.** Three arms rather than four, at −90°, 30° and 150° — three is the read the
procedural silhouette already had and is what tells a reactor from a tap at sprite size,
and the odd phase is what leaves the plan X-long so intake does not yaw it. The skeleton in
`kit.mjs` came out as `reactorBed` and `reactorIntakeArm`; each navy's module gained a
`reactorVessel` and a `reactorOutflow`. Seven lamps a model — the six run lights on the
slab's kerb and one mark on the vessel's crown — because the block's resting band names
only those; the feed throats, the vessel's ports and the outflow's mouth are built and clad
in each navy's unlit finish (§3.2 rule 2). All four bake warning-free at 180 m with a clean
light audit — no lamp on any of them shows under a cell from above, and each
bakes as one connected body.

The odd phase has one cost, and it is worth stating because it is the first thing the next
reader will ask: three arms are never symmetric fore-and-aft, so the plan's centre sits
15.5 m off the model's own origin on every navy. Nothing downstream minds — `normalise` in
`rosterModels.ts` centres on the bounding box before scaling, as it does for the Commune's
Bastion at x +26 — but the drum stands about a sixth of the footprint radius off the centre
of its own selection ring. The alternative is a Z-long plan that intake yaws, which is
worse.

## 5. After Phase 4

Every unit kind has a generated outline and `HAND_DRAWN_OUTLINE` is empty; every structure
kind has a model; `npm run check:models` covers every hull, structure and prop script, a
printed line each. Phase 5 was the fourteen environment props there were then, under the same
kit (#869), and Phase 6 the pristine pass that this whole path was built to make cheap (#919):
facet counts, panel density, light placement, one edit a navy. Both are done.

### The carriers — #840

[asset-prompts-3d.md](asset-prompts-3d.md) "The carriers"; wave 8, #838. The deck is the
shape problem: a carrier reads as one only if the deck it launches from reads from straight
above at 1 px/m. Every deck is built empty (§3.5), each cradle cut to its craft. The same
path as Phase 4, one `hull-designer` a navy and one `hull-reviewer` a navy, outside rule 3's
model of record by the owner's decision on #840.

| hull | navy | length | bake SIG | built | model |
| --- | --- | ---: | ---: | --- | --- |
| Gantry | Consortium | 140 m | 52 | deck empty, gate shut | `gantry-bathyarch.glb` |
| Rootstock | Commune | 115 m | 8 | deck empty | `rootstock-pelagia.glb` |
| Succentor | Directorate | 130 m | 20 | deck empty, clasps open | `succentor-directorate.glb` |
| Offertory | Knights | 120 m | 8.1 | cradles empty | `offertory-hadron.glb` |
| Spark | Consortium | 20 m | 40 | — | `spark-bathyarch.glb` |
| Runner | Commune | 14 m | 4 | — | `runner-pelagia.glb` |
| Treble | Directorate | 16 m | 8 | — | `treble-directorate.glb` |
| Versicle | Knights | 22 m | 9 | — | `versicle-hadron.glb` |

- **Gantry.** From `bathyarch`, as #2030 redrew it a submarine: `chinedHull` for the drive
  with `bowPlate`; a shop gallery a side over the after three fifths (`flankSlabs`, a body
  with seven bays let into its face and a roof plate to the same outline), each on eight
  `deckKnees` named `shop_knee`; `craneRails` along the roofs' outer eaves; `exhaustLouvres`
  on a plenum with a `stack`, its band and a `stackBand` throat on each roof aft; a `sail` at
  the slip's head, `cargoHatch`, `deckHatches`; and two shrouded screws abaft a skeg, each
  ring let into the keel flat (`skegScrews`). The Slipway's own words at a hull's numbers are
  kit.mjs `slipwayBed`, for the bed on the crown, the slip floor, its two line lights and the
  launch sill, and kit.mjs `slipwayGantry` for the crane; the shops are no longer
  `slipwayHall`. `craneLeg` (an A-frame a side) and `craneBogie` are handed to
  `slipwayGantry`, with `liftingBeam`, `craneCab`, `craftBerth` (a berth cut to `sparkPlan`,
  built empty) and `launchGate`. Built with the slip empty, the gate shut and the gantry
  parked between the berths. Resting lamps: the slip's line lights, the girder's worklight,
  the launch sill and the engine-room louvres (the chart's light), the stack throats, the
  sail's and the cab's ports, the bow lamp. Nothing is clad unlit: the under-way clause
  brightens the same lamps. The gate's flood at a launch is a transient.
- **Spark.** From `bathyarch`: `plantCylinder`, the Caisson's plant until #2030, as the cell,
  `squareWedge` for the nose with `bowPlate` as its bumper, `repairPatches`, `rivetRows`,
  `bowStencil`, `bowLamp`. New: `sparkPlan` (the craft's plan, which the Gantry's berths are cut
  to), `liftFrame` (rails, end bars, skids, four corner posts with hazard caps and lifting
  eyes), `craftDrive` (the drive box, the kit's `louvres` on its roof, an open screw on a hub
  drawn in astern) and `craftGun` (the Derrick's barbette at a craft's scale). Resting lamps:
  the two drive louvres and the nose mark. Nothing is clad unlit. The muzzle flare is a
  transient.
- **Rootstock.** `stem` on its own profile, swelling at four nodes and closed to a rounded
  growing tip at the bow, with no `nose`: a cone read as a ram on a hull that has nothing
  to ram with. Also `growthRings` at the four nodes plus a fifth behind the tip, a flat
  `driveFluke` with its port lobe the shorter, `sweptVein` and `navMarks`. New:
  `buddingSheaths`, the deck. Four sites, placed a side at a time, starboard first and
  alternating. Each is a `bud_site_<i>` frame yawed 16–19° forward-outboard from its node.
  It holds a ridge knuckle, the bract, the chitin lining of the hollow and a `spore_pod`
  scar at the root. The bract is an open U of membrane, swept along a pointed girth through
  kit.mjs `sweep`, with a lip 1.8 m broad. The deck is built empty (§3.5). Each hollow is sized to the
  Runner: 15.2–15.9 m long, 4.2–4.4 m across and 2.2–2.3 m deep. Resting lamps: two
  navigation marks, one on the crown behind the tip and one on the fluke. The
  node-to-node vein lights only under way, so it is clad in `bio_vein_unlit`. The lips'
  flare is the launch's +35 and carries no lamp.
- **Runner.** `podBody` closed at the bow, one `growthRings` ring at the leaf node, and one
  `finPair` of leaves named `seed_leaf` off that one node, on stalks and swept aft, opposite
  and unequal, with no ring, rib or vein. Also one `seedNodes` node under the chin to
  starboard, a `standingFluke` astern, and `navMarks`. No new builder. It is built in the
  water with its leaves spread, the only state in which it is drawn. Resting lamp: one mark
  on the crown. The lip's flare is the firing transient and carries no lamp.
- **Succentor.** Eight plates in one `lappedShell` call. The tail is two with a spine each
  (`spineRank`). The deck is five, 15.5 to 18.5 m long and 46 to 52 m across, each nearly as
  tall as the plate ahead (`fit`, new with #2271), so the back is flat under the berths and a
  join is a waist in the rim and a thin pale lip. The head is one plate with a closed prow.
  Then a slender `rostrum`, 2.9 m across, `telson` with the Dredge's tail spines, and a
  `listeningDome` 8.5 m across with its `aft` dome. The reach is two `antenna` calls, a scape
  and a bare whip each; the starboard one takes `branch`, a second and finer whip from its
  elbow, which is the hull's accent. `sweep` spreads it inboard of the first to its point,
  since two whips laid parallel are a claw's fingers, and all three end 0.25 m across.
  `foldedLimbs` puts a pair at each deck plate, five a side: a thigh out from under the rim to
  a knee about 6 m clear and the shank back under it. `rimSpines` puts one 4.4 m spine on each
  deck plate, 5 m ahead of the limb on the flank its cradle is not on, and four on the tail's
  rims. `cradles` (#840): one to a deck plate, alternating sides from the bow, three starboard
  and two port, each laid 30° outboard. Each cradle is a seat frame on the shell's
  least-squares plane, lifted clear of it. It holds a black floor cut to `trebleBody` through
  `bodyPlan`/`bodyEnvelope`, a steel coaming U open at the mouth, a lit sill across it, two
  launch mandibles and two open clasps. It is built empty. Resting lamps: the two rows of
  `photophores` down the deck's flanks, eight to starboard and six to port at stations of their
  own, plus the five sills. The launch flood is a transient; the dome, the antennae and the
  floors are dark.
- **Treble.** Three plates in `lappedShell`, fuller than the navy's (`trebleBody.lapped`), a
  needle of a `rostrum`, `telson`, two `antenna` calls at one set of numbers (a matched pair
  off the fore plate's shoulders, their points the bow), two `dorsalSpines` (port on the stern
  plate, starboard on the middle one), and the marks laid on the slope by `rimPhotophores`.
  New: `trebleBody`, the craft's stations stated once in the module because the Succentor's
  cradles are cut from them (`bodyShell` since #2271), its bow cone named `tongue` since #2027,
  when the cradles kept it and the craft took the needle; `craftGun`, the Chorister's spine-gun
  on a mount a craft's size; `claspLugs` at the waist. Resting lamps: two 0.6 m marks, one a
  side, never opposite; nothing else. Redrawn to the silhouette law in #2027, and in lapped
  plates in #2271.
- **Offertory.** `bladeBody` on the Antiphon's section, 0.55 by 1.6. `spine` twice: the
  fore ridge stands on the deck between the coamings, its inlay in `satinSeam`, and
  the after ridge runs down the grip. `bowPrism`, with its mark moved onto the deck's nose.
  `wings` under the Lance's names as a crossguard at the deck's heel, `edge.mat` unlit.
  Then `finAndKeel` and a crystal `drive` with the stern mark. New: `cradleDeck`, the
  flight deck over the fore half of the crown. It has two wells cut to `VERSICLE_PLAN`
  grown by 0.8 m of clearance, a dark-steel floor under each, a pale coaming round each,
  and a lit launch sill along each prow chamfer. Built empty. Resting lamps: the two
  sills, the bow mark and one stern mark. The fore inlay and the guard edges light under
  way and are clad. The launch flood is a transient.
- **Versicle.** `bladeBody` drawn straight from the guard to the nose, and `spine` with its
  inlay. `wings` as the Lance's crossguard at 22 m, `edge.mat` unlit. `point` as the
  emitter, one whole lamp, which is the Herald's and the Lance's idiom and not `bowArray`.
  Then `finAndKeel` and a crystal `drive` as the pommel, with no mark. New:
  `VERSICLE_PLAN`, the craft's plan held in the module so that craft and cradle are one
  outline. The script asserts its built bounds against it. Resting lamps: the emitter
  crystal. The guard edges light under way and are clad. No marks.

## 6. Out of scope

Stat blocks, doctrine, `UNIT_STATS`, tests and the balance harness — a hull's SIG is an
argument about sound and its silhouette is not, and the freeze in `CLAUDE.md` covers the
numbers regardless. Facet counts and finish, which are Phase 6's. Variants of the four
kinds then lock-free (since built, §3.4). A per-posture emissive channel, which §3.2 names and this plan does not
build.

## Related

- **[asset-prompts-3d.md](asset-prompts-3d.md)** — the blocks every script here
  transcribes, rule 3's Built branch, and the glow-band table
- **[graphics-standards.md](graphics-standards.md)** — the pipeline of record, the gates,
  and "Where the GLB comes from"
- **[roster-plan.md](roster-plan.md)** — the waves that authored these hulls, and §5's
  touch list this document finishes
- **[units.md](units.md)** — the stat blocks, the SIG figures and each hull's
  *Faction-locked* line
- **[systems-echo.md](systems-echo.md)** — the directional term and its 0.45 compass average
- **[systems-flora.md](systems-flora.md)** — the bio-reactor's radius, rate and SIG
- **[art-direction.md](art-direction.md)** — silhouette law and the Asymmetric Fidelity Law
- **[style-neon-noir.md](style-neon-noir.md)** — rule 3, glow encodes loudness, and the
  palette tokens `hex()` cites
