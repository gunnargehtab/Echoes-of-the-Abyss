Units — Prototype roster

**Glossary:** See [Glossary](glossary.md) for SIG, PF, HYD, PR and Resolution Tier definitions.

This document expands the prototype roster with concise stat tables, cost/production notes, and a playtest plan focused on verifying SIG ⇆ PR interactions across biomes.

Unit stat format

- SIG: reported as (idle / cruise / firing-burst)
- HYD: Hydrophone Rating, 0–100 — passive listening sensitivity (see systems-echo.md §3)
- PR: Pressure Rating (integer)
- Cost: Nodules, the account every hull is written in. A hull locked to Resonance Crystal or
  Biomass lists that too (economy.md §2, §8); the accounts are checked together and never
  exchanged
- Build time: seconds (prototype simulation)
- Berths: what the hull's crew occupies on the base, against the commander's grant
  (economy.md §10). Tonnage, not headcount: a Cruiser is three, a Chorister one
- Hold: for a transport, the berths of hull it carries (systems-echo.md §3, "A hull in a
  hold"). Tonnage carried, not crew: a hold of six takes three Corvettes or six scouts. The
  Hold Refit of systems-progression.md is a harvester's cargo hold, and not this
- Role: short
- Notes: design intent, biome synergies

---

Light Scout (Pelagia)

- Role: Recon / map control
- SIG: 6 / 12 / +15
- HYD: 70 (the sensor suite is most of the hull; it finds things, it does not fight them)
- PR: 1
- Cost: 50
- Build time: 12s
- Berths: 1 (economy.md §10)
- Speed: Very high
- Notes: Extremely low baseline SIG; excels in Kelp Forest and Thermal Veins. Fragile; primary scouting platform.

Corvette

- Role: Strike / raiding
- SIG: 28 / 28 / +25
- HYD: 50 (the baseline listener — the propagation model's BASELINE_HYD is calibrated to it)
- PR: 2
- Cost: 120
- Build time: 30s
- Berths: 2 (economy.md §10)
- Speed: High
- Notes: Versatile skirmisher. Good balance of noise and combat capability.

Cruiser

- Role: Fleet anchor / command
- SIG: 55 / 65 (active systems) / +30
- HYD: 65 (the "heavy sensors" below, made a number — a command hull hears for the fleet)
- PR: 2
- Cost: 420
- Build time: 90s
- Berths: 3 (economy.md §10)
- Speed: Medium
- HP: 1200
- Notes: Heavy sensors and sustained combat presence. Produces sustained SIG when power systems are online.

Abyssal Submersible (Directorate)

- Role: Deep operations / raiding
- SIG: 22 / 28 / +20
- HYD: 85 (the best armed ears in the game — the Directorate's "best HYD by a wide margin",
  systems-echo.md §8, is carried by their native hull)
- PR: 3
- Cost: 260, plus 80 Resonance Crystal — the crystal-locked hull, built to live where the
  crystal is (economy.md §8)
- Build time: 45s
- Berths: 2 (economy.md §10)
- Speed: Medium
- Notes: Born to depth; no refit required for abyssal pressure. Strong HYD synergy; benefits from Directorate listening mechanics.

Chorister (Directorate)

- Role: Cohort hull — the array. Picket, screen, and numbers
- SIG: 16 / 24 / +15 (the floor of the 16–35 band every Directorate hull sits in,
  habitats-art-brief.md; grown chitin over a pressure bladder has no engine to speak of)
- HYD: 75 (a cohort is a listener before it is anything else — above the Light Scout's 70,
  below the Submersible's 85, and the Cantor's +25 takes it to the 95 cap)
- PR: 2 on the hull. The Directorate's PR-3 baseline lifts it to 3 for nothing
  (systems-depth.md §3), so for them it is a deep hull that costs no crystal; anyone else
  buying one through a rendering contract gets a Mid-Water hull, and the Abyssal band stays
  crystal-gated (economy.md §7)
- Cost: 30, plus 20 Biomass — the cheapest hull in the game in Nodules, and the only one
  priced in the account that rises and falls with the map's health (economy.md §6, §8).
  A Draymaw's rendering (22) pays for one, a Hollow's (35) for one and change, a Sounder's
  (260) for a shift of thirteen. Through a rendering contract at 30%, the same Draymaw pays
  for a third of one — which is the whole of why the hull is the Directorate's without a
  faction lock (design notes)
- Build time: 10s
- Berths: 1 (economy.md §10)
- Speed: Slow (among the slowest combat hulls in the roster — factions.md, "Very many, cheap, slow")
- HP: 200
- Hull: 50 m — the shortest in the roster, and beneath a Sounder's notice (bestiary.md §4:
  the colossus grinds hulls of 95 m and up, which is the Submersible exactly)
- Weapon: 20 damage at 450 m, 1.5 s cycle (prototype). Not a §9 band; the roster's own
  arithmetic, and `ttkBands.test.ts` holds it: a Corvette kills one inside the Light Scout's
  ≤ 6 s, a Chorister duel lasts as long as a Corvette duel, and one alone needs thirty
  seconds against a Corvette. "Expendable" is a sum, not a claim
- Notes: Grown, not built — the cohort programme's own hull (economy.md §2). Quiet alone and
  loud in company: four idling in one Drift cell cross the ledger's 60 (bestiary.md §6), so
  a cohort massed on the ground that pays for it wears that ground — economy.md §9's
  guard-rail written into the hull. No torpedo tubes. Above 400 m the shallow penalty
  applies to it as to every hull the Directorate crews.

Clarion (Knights)

- Role: Line hull — the cone made a ship. Strike, escort, and the Order's answer
- SIG: **62 / 62 / +10** — and the first two are **cone** figures, not compass ones.
  [systems-echo.md](systems-echo.md) §8 measures a Knight hull's signature from its own bow:
  the listed 62 is what a listener standing ahead of it hears, 21.7 is what a listener on the
  beam hears, and 6.2 is what a listener astern hears. Averaged over the compass the term
  takes 62 to **27.9**, which is a Corvette's 28 — §8's balance clause, solved rather than
  chosen, and the whole reason the entry is 62 and not some rounder number. **The Clarion is
  the Corvette with its noise aimed**: louder than one in front, quieter than one behind,
  and level with one over the circle
- The firing figure is the Order's, not the hull's: energy is a different weapon class
  ([systems-combat.md](systems-combat.md) §3, §11), and the class replaces a hull's burst
  outright at +10 rather than scaling it. A 2.2×'d kinetic burst would be a number this hull
  could never emit, so `packages/shared/src/units.ts` reads it from `FACTION_COMBAT` instead
  of listing one
- HYD: 50 — a Corvette's ears exactly, and deliberately. §8: the term "changes what a Knight
  emits and never what a Knight hears", so everything this hull buys is on the emitting side
  and the trade is entirely positional
- PR: 2 — the Hadron baseline, so the hull grants nothing. The Order rents depth from the
  Sounding Spire's +1 ([factions.md](factions.md), "projects access"); a deep Knight hull
  would buy for 180 nodules what the doctrine charges 750 for
- Cost: 180. No Resonance Crystal — the Order's crystal goes into the Spire
  ([economy.md](economy.md) §2), and the Abyssal Submersible stays the roster's crystal-locked
  hull. **Two Clarions cost what three Corvettes cost**, which is the choice a Knight commander
  makes at the yard: numbers, or facing
- Build time: 40s
- Berths: 2 (economy.md §10)
- Speed: 75 (below the Corvette's 85 — a longer hull built around a bow array)
- HP: 420
- Hull: 90 m
- Weapon: 60 damage at 700 m, 2.25 s cycle (prototype). A third more reach and a heavier
  discharge than a Corvette, paid for on the cycle — sustained damage lands at 26.7/s against
  the Corvette's 27.8. Inside [systems-combat.md](systems-combat.md) §9's bands on all four
  counts, and `ttkBands.test.ts` holds them
- **Crystal-locked: no. Faction-locked: yes — and it is the roster's first.** See the design
  note below; the short version is that a cone figure is unreadable without the term, and the
  term is one navy's
- Notes: The hull the directional term was written for, and the one the Order's missions have
  been short of since [mission-aptitude.md](mission-aptitude.md). A Clarion travelling at a
  listener is the loudest thing that listener will hear all match; a Clarion travelling away
  is quieter than a Corvette running silent. *Never travel at a listener* is a rule about
  routes rather than about a button (§8), and this is the hull that makes it expensive to
  forget. It does not change the seven Order mission literals, which still field generic
  hulls Knight-rigged and still say so — switching one is a document's decision before it is
  a literal's

Harvester

- Role: Resource production (economy)
- SIG: 18 (idle) / mining follows the throttle — 12 / 25 / 45 / 68 (see economy.md §3)
- HYD: 30 (dredge gear deafens its own hydrophones — deliberately below the HYD-40 floor
  for reading Echo Marks, systems-echo.md §7: a harvester cannot even read the residue
  of a fight, so escorting the economy is a real job)
- PR: 1–2 (variant)
- Cost: 80
- Build time: 20s
- Berths: 1 (economy.md §10)
- Production: 50-nodule cargo per trip at Standard throttle, cut at a flat 10/s on the node;
  the throttle scales the load, not the cut, so Overburden hauls 70 and stands there longer
  for it (economy.md §3). Income is the round trip, so route length is part of the price
- Notes: Mining is loud; economy is a noise source. Pelagia harvesters are quieter by design (see factions.md).

---

Core structures — the base-building loop

Every faction fields these four; they are the C&C skeleton the faction-specific structures
below decorate. Numbers are transcribed into `packages/shared/src/structures.ts`.

Bastion (Structure — all factions)

- Role: HQ, structure commissioning, harvester deposits — and the match's stake
- SIG: 35 sustained
- HYD: 60 (a base mounts the largest fixed arrays a faction owns)
- HP: 5000
- Cost: — (one per player, never rebuilt; losing it is elimination)
- Produces: Harvesters
- Berths granted: 16 (economy.md §10)
- Notes: The win condition. A settlement hums; it can never run silent.

Nodule Refinery (Structure — all factions)

- Role: Harvester deposit point
- SIG: 65 sustained (economy.md §4 — the loudest permanent thing you own)
- HP: 1500
- Cost: 300
- Build time: 45s
- Notes: Enables refine-forward play: a refinery beside a contested field shortens the
  haul and plants a 65-SIG beacon on contested ground. That trade is the economy.

Foundry (Structure — all factions)

- Role: Unit production
- SIG: 25 idle / 55 while the line runs
- HP: 2000
- Cost: 400
- Build time: 60s
- Produces: all combat hulls and harvesters
- Berths granted: +8 each while commissioned, to the ceiling of 40 (economy.md §10)
- Notes: A producing base is audibly producing. Also the only thing that raises the berth
  ceiling, which is why a base that *could* field forty hulls hums before it does.

Sentinel Turret (Structure — all factions)

- Role: Static defence
- SIG: 12 idle / +30 firing burst
- HYD: 55
- HP: 1000
- Cost: 250
- Build time: 30s
- Damage: 50 at 700 m, 2.25 s cycle — solved from [systems-combat.md](systems-combat.md)
  §9's band: a Corvette in ~18 s. It deters and punishes; it does not delete
- Notes: An ambush predator — near-silent until it fires, then it tells the region.

Construction rules (prototype): sites must rise within 1,500 m of an existing own
structure — the same 1,500 m a Standing Wave pairs across, so a Spire chained off its partner
always pairs (#372) — broadcast at SIG 70 for the whole build time, and start at 10% hull. See
economy.md and systems-echo.md §2 — construction is loud.

---

Faction structures

Each navy adds exactly one signature structure to the core four, and each is an argument
about one input of the detection formula — the four structures cover the four levers:
the Barge bends PF, the Cantor raises HYD, the Spire grants PR, and the Veil suppresses
SIG itself. Numbers and effects are transcribed into `packages/shared/src/structures.ts`
and `STRUCTURE_AURAS` in `packages/shared/src/constants.ts`.

Baffle Barge (Structure — Consortium)

- Role: Noise masking support
- SIG: 30 idle / 40 active
- HYD: 40 (poor ears that cannot move, and enough where the water carries: moored in the lay-bys
  of a PF 1.6 trench, a pair of them names a whole picket, [mission-baffle.md](mission-baffle.md) §4)
- PR: 2
- Cost: 600
- Build time: 120s
- Effect: Projects a 400 m noise-masking bubble that reduces PF for units inside by 0.6× (prototype value)
- Notes: Expensive support structure that enables loud armies to advance.

Spore Veil (Structure — Commune)

- Role: Living spore cloud / mutual concealment
- SIG: 20 idle (a breathing bed; the cloud itself is silent)
- HP: 900
- Cost: 450
- Build time: 90s
- Effect: Maintains a 350 m spore cloud (radius tunable). Everything inside — friend or
  foe alike — emits at 40% SIG and is hydrophone-blind (effective HYD 5). The symmetry
  is the design (systems-echo.md §8): it hides them from you and you from them.
- Notes: The Commune does not weaponise the bloom; it is simply the only navy whose
  doctrine already works silent and blind. Anyone who follows them into the veil fights
  on Commune terms.

Cantor (Support — Directorate)

- Role: Listening dome
- SIG: 35 idle
- PR: 2
- Cost: 300
- Build time: 80s
- Effect: Grants allied units +25 HYD, capped at 95, within a 1,200 m dome
- Notes: Increases detection resolution for allies; central to Directorate doctrine. The
  bonus lifts a Corvette (HYD 50) past a Cruiser's ears and an Abyssal Submersible to the
  cap — inside the dome, everything listens like a Listener. (An earlier draft said
  "+1 effective HYD", which is not meaningful against the 0–100 HYD scale.)

Hadron Spire / Sounding Spire (Structure — Knights)

- Role: Projected depth access / resonance node
- SIG: 30 idle hum (tunable) / 80 when active — "active" means the depth grant is
  load-bearing (some allied unit under the aura is genuinely below its own PR) **or an
  interval is held**: a Spire paired into a Standing Wave corridor sings at 80 from both
  ends for as long as the corridor stands, whatever is under it
  ([mission-standing-wave.md](mission-standing-wave.md) §4 — a hazard nobody can hear is
  confusion, not dread). Deep play under a spire is never quiet; that is the price of
  rented depth, and a kill-line announces itself for the same reason.
- PR: 2
- Cost: 750
- Build time: 150s
- Effect: Grants PR+1 to allied units within 600 m and can form Standing Wave corridors when two nodes pair.
- Notes: High-cost strategic structure; transforms local depth economics.

The rung, and two hulls a navy (#436, transcribed in #461)

Status: **transcribed.** Every entry below is in `packages/shared/src/units.ts` and
`structures.ts`, each SPEC comment citing its stat block here, and `unitAvailableTo` returns
true for exactly the navy each hull is written for. Every entry was written to the roster's own
rules — a stat line that is an argument about sound or depth, a berth figure, a weapon inside
[systems-combat.md](systems-combat.md) §9's bands, and a faction lock only where the entry
cannot be read outside the navy — so that transcribing one was a literal's job and not a design
decision. The effect hulls run in `packages/backend/src/sim/systems/hullEffects.ts` and the
auras system; their figures are `HULL_EFFECTS` in `constants.ts`.

Why this exists: three of the four navies field an identical combat roster, one hull in the
game carries a faction lock, and Resonance Crystal — "the tech gate for every faction"
([economy.md](economy.md) §2) — gates four structures and one hull. That is a one-rung tree
with the rung at the top. [factions.md](factions.md) promises four armies (*few, heavy,
tough · many, fast, fragile · very many, cheap, slow · very few, elite, precise*) and the
roster delivers one army in four colours. The shape below is: **one more yard**, crystal-locked,
and **two hulls a navy** — the first at the Foundry, so it is an opening; the second behind the
rung, so the crystal is a decision about *what* to field and not only about where.

Slipway (Structure — all factions) — the rung

- Role: The second yard. Produces each navy's second exclusive hull, and nothing the Foundry
  already builds
- SIG: 30 idle / **70 while the line runs** — louder than a Foundry's 55, and the loudest line
  in the base. A navy building its upper tier is audibly building it, which is the whole of
  [economy.md](economy.md) §1 applied to tech: the ambition is heard before the hull is
- HP: 2500
- Cost: 600 — **Nodules only**, which is a correction rather than a discount. It carried a
  signature structure's 120 Crystal on the reasoning that it was "the same kind of decision:
  the deep, spent on a building", and the decision it actually made was the opposite one.
  [economy.md](economy.md) §8 names the crystal-locked producibles exactly — the four
  signature structures and the Abyssal Submersible — and this yard is in neither group: it
  is shared, and the price was added past what the doc specifies. The consequence was a
  circle. Crystal is Abyssal, so working it needs PR-3; of the three sources of a rented PR
  in the game the Commune's is a hull *this yard builds*, and the Consortium has none at all
  — so two navies needed the rung to reach the crystal that bought the rung, and neither
  ever built one (#467, #491). The crystal stays where §8 puts it: on what the yard lets you
  **field**
- Build time: 120s
- Berths granted: +8 while commissioned, to the ceiling of 40 ([economy.md](economy.md) §10) —
  so the ceiling is a Bastion, two Foundries and a Slipway, and a navy that wants forty berths
  has to want the rung
- Notes: One per navy is enough and two are allowed; the second buys a line, not a tier. A
  Slipway lost mid-match takes its eight berths and its line with it — the hulls it launched
  stay afloat
- The refit line: every one of the five fleet-wide refits in
  [systems-progression.md](systems-progression.md) §2 is produced here, at the same 70, and
  occupies the line a hull would. A navy refitting is a navy not launching its second hull,
  and a second Slipway is how it does both

Bathyarch Consortium — *few, heavy, tough*

Tender (Foundry)

- Role: The repair hull. The Consortium's identity is *best repair* and nothing in the
  roster repairs; this is the hull that makes attrition a doctrine rather than a word
- SIG: 48 / 55 / — (no weapon). **+12 while working**: a floating workshop is pumps,
  welding and hull plate, and a force that is healing is a force that is heard. A Consortium
  push repairs *behind* the Baffle Barge or it repairs in the open
- HYD: 40
- PR: 2
- Cost: 320
- Build time: 50s
- Berths: 2
- Speed: 45
- HP: 900
- Effect: Restores 15 HP/s to one allied hull within 300 m, nearest first. Never touches
  unhealable damage ([systems-depth.md](systems-depth.md) §2): crush and sour stay crushed and
  sour, which is what keeps depth a commitment even for the navy with the tenders
- Faction-locked: yes. The repair rate is the Klaxon's other half — a navy built to survive
  being heard needs the thing that makes surviving cumulative — and a Commune Tender would be
  the quietest repair in the game bolted onto the navy that never stands still to use it

Bulwark (Slipway)

- Role: The heavy. Line-breaker, torpedo-eater, and the hull built to stand in front of a
  Bastion and stay there
- SIG: **70 / 75 / +30** — the loudest hull in the game, and the Klaxon is never off it:
  +12% damage while SIG > 60 is a Bulwark's resting state, not a choice
- HYD: 35
- PR: 2
- Cost: 700
- Build time: 120s
- Berths: 4 — a Cruiser and a third, in tonnage, which is what makes a Bulwark line the
  Consortium's whole grant
- Speed: 30 — the slowest hull in the roster
- HP: **2400**. §9: *survives three torpedoes, dies to four* is the Cruiser's band; a
  Bulwark survives six. "Armour that makes surviving the torpedo the plan"
  ([systems-combat.md](systems-combat.md) §11) is this hull's stat line
- Weapon: 220 damage at **800 m**, 6.0 s cycle (36.7/s). Outranges a Sentinel Turret's
  700 m, which is the point: a Bulwark shoots the static defence from outside it, and the
  Bastion behind it from inside its own hull's tolerance. Bands to hold on transcription:
  kills a Corvette in ≥ 12 s (two cycles), a Bastion alone in ~135 s, and dies to Corvette
  guns in ≥ 82 s — an anchor that does not fall to chip damage, §9's rule for the Cruiser
  applied twice over
- Faction-locked: yes — "few, heavy, tough" is the navy, and a hull that is loud by
  construction in a navy that is punished for being loud would be a Corvette with a worse
  price

Pelagia Commune — *many, fast, fragile*

Spinner (Foundry)

- Role: The mine-layer. The Commune is the mine navy ([systems-combat.md](systems-combat.md)
  §11 — grown, living mines, cheaper and more of them) and no hull in the roster lays them at
  more than one
- SIG: **8 / 14 / —** — no weapon; a Spinner is quieter running than a Light Scout idling
- HYD: 55
- PR: 1
- Cost: 150
- Build time: 25s
- Berths: 1
- Speed: 80
- HP: 260
- Effect: Carries **4 mines** against the roster's one, and regrows one every 40 s while
  inside a Spore Veil or within 300 m of a Bastion. Laying is silent; the mine's own trigger
  bar is §6's and unchanged
- Faction-locked: yes. The Commune's mine cap (18 against 12) is the doctrine and this hull
  is the way to reach it; the Consortium with Spinners would be the loud navy laying the quiet
  navy's wall

Sower (Slipway)

- Role: The terraformer. *Deepbloom structures slowly convert Abyssal tiles into habitable
  ones* ([factions.md](factions.md)) has been the Commune's headline for as long as the
  document has existed and nothing in the game does it. This is the first thing that does,
  in the one form the simulation can already carry: rented depth ([systems-depth.md](systems-depth.md)
  §3, the Sounding Spire's grant)
- SIG: 20 / 26 / — (no weapon). **45 while seeding** — the bloom is a chemical roar, and a
  Commune force that has made the deep habitable has told the map where
- HYD: 60
- PR: **2** — the only Commune hull above PR-1, grown for the water it plants
- Cost: 380 — **Nodules only**. It was crystal-locked "like the Submersible, for the same
  reason: it is the hull built to live where the crystal is", but the Submersible *works*
  the crystal and this hull is what makes the crystal workable, so the same reason points
  the other way: a key priced in the thing it unlocks is not a price, it is a wall. Symmetry
  with the Order settles it — the Cantus grants the same +1 PR by standing still, is built at
  the Foundry, and costs 400 Nodules and no crystal, so the Knights open the deep whenever
  they choose to pay for it. This is the Commune's answer to the same water, priced the same
  way (#467, #491)
- Build time: 70s
- Berths: 2
- Speed: 55
- HP: 500
- Effect: After 20 s stationary it is *seeded*, and grants **+1 PR within 400 m** to allied
  hulls for as long as it stands there. A PR-1 Corvette under a Sower works Mid-Water; under a
  Sower and a second Sower it does not go deeper — the grant does not stack, exactly as the
  Spire's does not
- Faction-locked: yes — the entry is a bloom, and the Directorate would use it to be somewhere
  it was already born to be

Abyssal Directorate — *very many, cheap, slow*

Precentor (Foundry)

- Role: The ears on the move. The Cantor's dome does not travel; a swarm that arrives in
  numbers has to know first *where it is going*
- SIG: 12 / 18 / — (no weapon)
- HYD: **95** — the cap, mobile. The best ears in the game, on a hull that is only ears
- PR: 3 (PR-2 on the hull, the Directorate's baseline lifting it — the Chorister's rule)
- Cost: 200, plus 30 Biomass
- Build time: 30s
- Berths: 1
- Speed: 50
- HP: 220
- Effect: Grants **+10 HYD within 500 m** to allied hulls, capped at 95 — a Cantor's dome at a
  third of the radius, moving at the swarm's pace. Under a Cantor as well it adds nothing: the
  cap is the cap
- Faction-locked: yes. A 95-HYD hull is the Listening made a ship; the Consortium with
  Precentors would hear what its doctrine says it does not need to

Dredge (Slipway)

- Role: The hull for the floor of the map. The crystal field sits at 2,400 m and every navy
  raids it; the Directorate is meant to *hold* it, and a PR-3 hull under crush at 2,400 m
  ([systems-depth.md](systems-depth.md) §3) holds it on a clock
- SIG: 40 / 52 / +25 — loud for a Directorate hull, on purpose: a Dredge at the field is the
  tell that the field is held
- HYD: 70
- PR: **4** — the only PR-4 entry in the roster. Nothing below the Abyssal floor crushes it
- Cost: 450, plus 60 Biomass and 40 Resonance Crystal — three accounts, the first hull priced
  in all of them
- Build time: 80s
- Berths: 3
- Speed: 35
- HP: 1400
- Weapon: 120 damage at 650 m, 3.0 s cycle (40/s). Bands to hold: kills a Corvette in ~12 s
  and a Cruiser in ~30 s; dies to Corvette guns in ~50 s
- Faction-locked: yes — a PR-4 hull sold to any navy with a rendering contract would sell the
  bottom of the map, and [economy.md](economy.md) §7 makes the deep a thing somebody pays for

Hadron Knights — *very few, elite, precise*

Cantus (Foundry) — the early tempo tool

- Role: Projected depth, mobile and cheap. The Order's win condition "is meant to be early"
  ([economy.md](economy.md) §9) and its cheapest way down was a 750-nodule, 120-crystal Spire on
  a 150 s build. This is a Spire's grant on a hull, at a third of the price and none of the
  crystal, so two Clarions and a Cantus can raid the field in the opening
- SIG: **10 / 10 / —** moving; **80 while singing** — the Spire's figure, for the Spire's
  reason: rented depth is never quiet
- HYD: 50
- PR: 2
- Cost: 400
- Build time: 60s
- Berths: 2
- Speed: 55
- HP: 600
- Effect: Stationary for 10 s it *sings*: **+1 PR within 300 m**, and SIG 80 in every quarter —
  the one Knight hull the directional term does not apply to, because a resonance node is
  omnidirectional by construction ([systems-echo.md](systems-echo.md) §8, the ping's exemption).
  Moving, it is silent and grants nothing. Does not pair into a Standing Wave; the corridor is
  the Spire's
- Faction-locked: yes — the entry is the Spire's term on a hull, and the Spire's term is one
  navy's crystal

Reciter (Slipway)

- Role: The precise one. A glass cannon whose whole existence is the quarter it is loud in
- SIG: **90 / 90 / +10** — cone figures, like the Clarion's: 90 ahead, 31.5 on the beam, 9
  astern, **40.5 over the compass** — louder than a Corvette and quieter than a Cruiser on
  average, and the loudest thing on the map from the front. A Reciter travelling at a
  listener is classified from ~2,000 m; travelling across it, from ~700
- HYD: 50
- PR: 2
- Cost: 260
- Build time: 45s
- Berths: 2
- Speed: 70
- HP: 300
- Weapon: 140 damage at **1,000 m**, 4.5 s cycle (31.1/s) — outranges the Cruiser's 900.
  Bands to hold: kills a Corvette in ~14 s and a Light Scout in two cycles (the stat line is
  the spec, and 140 does not reach a Scout's 180; an earlier draft claimed one); dies to a
  Corvette in ~11 s if the Corvette gets there. The trade is the whole hull: it wins every
  fight it arranged and loses every one it did not, which is [factions.md](factions.md)'s
  sentence about the navy
- Faction-locked: yes, for the Clarion's reason exactly: a cone figure is unreadable without
  the term, and another navy's Reciter would emit 90 in every direction

The transports — one a navy (roster-plan.md wave 1, #495, #501)

A transport carries hulls, and what a hold does to the acoustic picture is one rule,
[systems-echo.md](systems-echo.md) §3, "A hull in a hold": a carried hull is not in the water
— no position, no SIG, no ears, unresolvable at any tier, still counted against the berths,
taking the carrier's depth and Pressure Rating and dying with it — and the load is heard as
**+3 SIG per berth carried**, at every posture, Silent Running included, and as nothing else.
Every SIG figure below is the *empty* figure; a full hold adds three times its capacity, and
the full figures are written beside them. Embarking is an order given to the hull, which
closes on its carrier and boards with 150 m of water or less between the two hulls, and
within 100 m of its depth. The water is measured from hull to hull, half of each one's length
off the distance between their middles, so no pair is too long to board
([#2498](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2498)). No hull boards
through rock: it goes round until the straight way to its carrier is water, at its own depth or
the carrier's. Disembarking is an order given to the carrier, which lands its whole hold in a ring around itself, at its
own depth. Where rock or the map's edge is in the way of its place on the ring, a hull takes
the nearest free one that has water all the way, so none is landed inside a wall or past one
([#2390](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2390)). In a corner too
tight for the whole hold two may land close, and part at once. None of the four carries a
weapon, and none can be carried: a hold is not a berth for another hold. Each is the fourth
line of its navy's argument, and each is that navy's way of *arriving*.

Freighter (Foundry)

- Role: The armoured hold. Six berths of hull moved in one slow, loud, very tough hull — the
  Klaxon's transport is the one that is heard coming and arrives anyway
- SIG: 30 / 50 / — (no weapon), empty; **48 / 68 full**. A loaded Freighter under way is louder
  than a Cruiser under way — 68 against 65 — and it stays that loud under Silent Running: a
  hold cannot be hushed
- HYD: 35
- PR: 2 — the Consortium baseline, and the rating everything aboard takes for the trip, which
  is what makes the hull a *depth* argument: a hold of PR-1 scouts crosses the Shelf line
  aboard a Freighter and comes out of it below
- Cost: 260
- Build time: 60s
- Berths: 3
- Hold: **6** berths — three Corvettes, or two Cruisers, or a Bulwark and two scouts
- Speed: 30
- HP: 1800 — the Bulwark's plate on a hull with nothing to shoot back with. What a Freighter
  buys is that being found is not the same as being sunk
- Faction-locked: yes. Eighteen SIG of load on a hull that runs at 68 is only readable inside
  a doctrine that plans to be heard; a Commune Freighter would be a hull the Veil could never
  sail quietly and never afford to lose

Drifter (Foundry)

- Role: The quiet way in. Two berths of hull moved at 90 m/s and SIG 10 — a Corvette, or a
  pair of scouts, arriving somewhere nobody was listening
- SIG: 4 / 10 / — (no weapon), empty; **10 / 16 full**. A full Drifter at cruise is a Light
  Scout at idle: the quietest way the roster moves a Corvette anywhere
- HYD: 45
- PR: 1 — the Commune baseline, and the hull's own. A Drifter is a horizontal argument, not a
  vertical one; a Commune that wants its Drifters under the Shelf line buys the Pressure Refit
  like every other Commune hull
- Cost: 90
- Build time: 30s
- Berths: 1
- Hold: **2** berths — one Corvette, or two scouts
- Speed: 90 — faster than anything it can carry
- HP: 300 — a Corvette's. Found is sunk, which is the Veil's bargain on every hull it fields
- Faction-locked: yes. SIG 10 at 90 m/s is the Veil's floor written onto a drive, and a
  Klaxon Drifter would be the quietest hull on a navy whose doctrine is to be heard

Verger (Foundry)

- Role: The cohort's way down. Four berths of hull taken below the Shelf line at PR-3 without
  paying four descents: the Listening does not dive its cohort, it carries it
- SIG: 14 / 26 / — (no weapon), empty; **26 / 38 full**
- HYD: 60
- PR: 3 — on the hull, not lent by the baseline. A cohort of Choristers, or two Corvettes,
  crosses the layer at the Verger's rating and lands at the Verger's depth, and the one descent
  the trip pays for is the Verger's own
- Cost: 140, plus 30 Biomass — the Precentor's price shape, the cohort programme's account
- Build time: 45s
- Berths: 2
- Hold: **4** berths — four Choristers, or two Corvettes
- Speed: 40
- HP: 800
- Faction-locked: yes (#1582). It takes a cohort under the layer for one descent, and only
  the navy whose cohorts belong below the layer has a descent to save. It was locked by its
  Biomass price alone until #1582, which left the Directorate four hulls of its own against
  everyone else's ten

Antiphon (Slipway)

- Role: The Order's way of arriving somewhere it has not built a Spire. Three berths of hull,
  and what it lands, lands with **+1 PR for 20 s** — a Standing Wave's grant at a hull's
  scale, for exactly as long as it takes a landing to become a raid or a mistake
- SIG: **12 / 35 / —** (no weapon), empty; **21 / 44 full** — and the figures are **cone**
  figures, as every Order hull's are ([systems-echo.md](systems-echo.md) §8): 35 ahead, 12.3
  on the beam, 3.5 astern, 15.8 over the compass. An Antiphon runs quiet by running away and
  lands loud by turning to
- HYD: 50
- PR: 2 — the Hadron baseline. The grant is what it carries, not what it is: an Antiphon rated
  2 lands a hull rated 3, for twenty seconds
- Cost: 300, plus 40 Resonance Crystal — a Slipway hull, so a decision the crystal buys
- Build time: 70s
- Berths: 2
- Hold: **3** berths — a Clarion and a scout, or three scouts
- Speed: 60
- HP: 700
- Effect: Every hull it disembarks carries **+1 PR for 20 s**, the Spire's grant on a clock.
  It does not stack with a Spire, a Cantus or a Sower — one band rented, never two — and it
  does not renew: what is landed below its own rating has twenty seconds to win, retreat, or
  start to crush
- Faction-locked: yes — the cone figure fails the Clarion test the way the Clarion does, and
  the grant is the Spire's, which is the Order's

The scouts — one a navy, and two ways of not being heard

The Light Scout is nobody's, and it is the hull three navies out of four still find things
with. These four are how each navy finds things *itself*. None of them carries a gun: the
Light Scout is the scout that also shoots, and each of these spends its tonnage on one
sensor argument instead. Two of them are the wave's mechanisms made into hulls — the Beacon
is a ping on a cadence, the Glider is a drive that can be switched off
([systems-echo.md](systems-echo.md) §5, §6) — and the other two are the two ways a hull can
listen: by sitting still, and by being pointed the right way.

Beacon (Foundry)

- Role: The picket that shouts. A cheap active sonar fired every 20 s without an order, and
  nothing else — the Klaxon does not sneak, it pings and reads the return
- SIG: 30 / 42 / — (no weapon), and **80 on every ping**, against the 95 a commander's button
  costs. Loud at rest for a scout, which is the point: this hull was never going to hide
- HYD: 55 — deliberately mediocre. A Beacon that could listen its way to a contact would not
  need the cadence, and the hull would stop meaning anything
- PR: 1
- Cost: 110
- Build time: 22s
- Berths: 1
- Speed: 60
- HP: 260
- Effect: A ping every **20 s** while the hull is alive, at SIG 80 — **808 m** of Tier-4
  reveal and **2,156 m** of self-reveal, both falling out of the propagation model at that
  loudness rather than authored beside it ([systems-echo.md](systems-echo.md) §5). A cadence
  is a rhythm and a rhythm can be read: a Beacon buys its navy continuous coverage and sells
  its enemy a schedule. The twenty seconds run from the start of one ping to the start of the
  next. A ping that falls due while its commander's own is still sounding is dropped, and the
  one after it keeps its place
- Faction-locked: yes. A picket that reveals its owner on a clock is only legible inside a
  doctrine that plans to be heard; anywhere else it is the Clarion test failed the same way

Glider (Foundry)

- Role: The quiet way out. A hull that cuts its drive and coasts, still under way at an
  acoustic floor nothing else in the roster reaches while moving
- SIG: 8 / 16 / — (no weapon), and **1.8 gliding** — half its Silent Running figure, which is
  what engine off is for every hull ([systems-echo.md](systems-echo.md) §6). A Light Scout
  with its engine off is quieter still and is a rock; the Glider is the only thing that is
  quiet *and going somewhere*
- HYD: 45 — the worst ears of the four, and not an oversight. The Veil's scout is built to be
  *not heard* rather than to hear: it finds things by being able to go and look
- PR: 1 — the Commune baseline, and the hull's own
- Cost: 70
- Build time: 16s
- Berths: 1
- Speed: 105, and **35 gliding** — a third, kept when every other hull would be stopped dead
- HP: 200
- Faction-locked: yes. A hull that spends half its life switched off is a floor no other
  economy could stand behind: the Commune fields many of everything, and a navy of few heavy
  hulls cannot buy a scout that is not always scouting

Acolyte (Foundry)

- Role: The ears that sit still. The Listening's hydrophones made into a hull that holds a
  chokepoint rather than one that drives past it
- SIG: 10 / 20 / — (no weapon)
- HYD: 60 under way, **85 stationary**. The gap between the two figures is the whole hull:
  worth about a resolution tier at the ranges a chokepoint watch is set at, and paid for by
  being the slowest scout in the game
- PR: 2 — on the hull, the Directorate baseline lifting it to 3, which is the Chorister's rule
- Cost: 90, plus 15 Biomass — the cohort programme's account, at a scout's scale
- Build time: 20s
- Berths: 1
- Speed: 40
- HP: 200
- Faction-locked: yes (#1582). The tier it gains sitting still is the Listening, the
  Directorate's ears made into a hull; under any other flag it is a slow Light Scout. Locked
  by its Biomass price alone until #1582, as the Verger was

Herald (Foundry)

- Role: The scout that scouts by leaving. 100 m/s, and a signature that is loudest exactly
  where the enemy usually is not
- SIG: **14 / 45 / —** (no weapon), and the figures are **cone** figures as every Order hull's
  are ([systems-echo.md](systems-echo.md) §8): 45 ahead, 15.8 on the beam, 4.5 astern. A
  Herald running away is the quietest fast hull on the map; a Herald facing you is the
  loudest scout in the game
- HYD: 55
- PR: 1 — the Hadron baseline
- Cost: 100
- Build time: 20s
- Berths: 1
- Speed: 100
- HP: 240
- Faction-locked: yes. The cone term is one navy's doctrine and not physics
  ([systems-echo.md](systems-echo.md) §8), so another navy's Herald would emit 45 in every
  direction: a scout as loud at cruise as a Cruiser, with nothing bought for it. The lock is
  the stat line being readable at all

The ordnance hulls — one a navy, and one corner of the triangle each

[systems-combat.md](systems-combat.md) §2 puts three weapon classes in a cycle: guns beat
torpedoes, torpedoes beat loud heavies, mines beat committed pushes. Until now every navy
fought that triangle with the same tubes. These four are how each navy *argues* it — the
Consortium spends everything at once, the Commune lies, the Directorate bombs upward out of
water it already owns, and the Order fires once, at something it is looking at.

Broadside (Slipway)

- Role: The alpha strike. Four tubes and a magazine of four, and no gun at all — twelve
  seconds of ordnance, then ninety of sailing home empty
- SIG: 42 / 58 / — (no gun). The figure that matters is not listed: four launches at +25
  apiece put a hull already in the high fifties into ping territory, which is the Klaxon
  paying for its own doctrine
- HYD: 45
- PR: 2 — the Consortium baseline
- Cost: 400
- Build time: 70s
- Berths: 3
- Speed: 40
- HP: 700
- Effect: a **magazine of four** against the roster's two ([systems-combat.md](systems-combat.md)
  §5). Rearm is unchanged — a Bastion or a Foundry, 15 s a torpedo — so a spent Broadside is
  out of the fight for a minute, which is the cost the four tubes are bought with
- Faction-locked: yes. A navy that plans to be quiet cannot spend everything in twelve
  seconds and be useless for ninety; the Consortium is the only one whose doctrine already
  pays that bill

Weaver (Foundry)

- Role: The lie. Three noisemakers in a magazine, laid on the move ahead of an approach —
  the Veil's other silent weapon, and the only hull in the roster that wins by making noise
- SIG: 12 / 22 / — (no weapon). The hull is quiet and the things it leaves behind are not
- HYD: 50
- PR: 1 — the Commune baseline
- Cost: 150
- Build time: 32s
- Berths: 2
- Speed: 75
- HP: 320
- Effect: **three laid decoys**, one every 3 s, at SIG 45 for 25 s each
  ([systems-combat.md](systems-combat.md) §5, "A screen, laid") — quieter and longer than
  the countermeasure every combat hull carries, because a countermeasure has to out-shout
  one hull for a few seconds and a laid decoy has to be mistaken for a hull for as long as
  an approach takes. They break seekers too: it is the same emitter, and the loudest thing
  now still wins
- Faction-locked: yes. Only the Veil prices its decoys against a Veil. A navy that is
  already the loudest thing in the water gains nothing by adding three contacts to its own
  picture; a navy that is normally four quiet hulls gains an army that is not there

Thurible (Slipway)

- Role: The censer. A PR-3 hull that fights *upward* — depth charges fused above itself,
  into water the Listening does not own. The deep is a sanctuary from guns; this is how the
  navy that lives there reaches out of it
- SIG: 16 / 28 / — from the hull, and **85 at every detonation**, a band away
  ([systems-combat.md](systems-combat.md) §8)
- HYD: 65
- PR: 3 — on the hull, and it is the weapon's precondition rather than a bonus: a hull that
  bombs upward has to be under something first
- Cost: 300, plus 40 Biomass — the cohort programme's account
- Build time: 60s
- Berths: 3
- Speed: 42
- HP: 620
- Effect: a **charge rack on 6 s**, half the general cooldown, plus a 45-damage gun at 500 m
  — short and slow, so the hull is not helpless between racks and is not mistaken for a line
  hull either. A floated charge rises at the *ascent* rate, a third
  of the descent, so the shallow attack is slow where the deep one is fast — the defender
  above gets three times the warning a defender below does, and that asymmetry is
  [systems-depth.md](systems-depth.md) §2 arriving in the weapon
- Faction-locked: yes (#1582). Only the Directorate lives deep enough for *up* to be where
  the enemy is, and a charge set to burst above the hull that dropped it is that navy's
  argument and nobody else's. Locked by its Biomass price alone until #1582

Lance (Slipway)

- Role: The committed shot. One torpedo, a magazine of one, and a tube that refuses any
  bearing outside the hull's own cone — you can only fire at what you are facing, and a
  hull facing you is at its loudest
- SIG: **20 / 50 / —**, and the figures are **cone** figures as every Order hull's are
  ([systems-echo.md](systems-echo.md) §8): 50 ahead, 17.5 on the beam, 5 astern. The hull is
  loudest in exactly the arc it can shoot through, which is the whole trade written as one
  stat line
- HYD: 50
- PR: 2 — the Hadron baseline
- Cost: 320, plus 40 Resonance Crystal — a Slipway hull, so a decision the crystal buys
- Build time: 60s
- Berths: 2
- Speed: 65
- HP: 380
- Effect: the torpedo it launches **holds the solution it was fired with** and never
  re-acquires. That is the triangle's missing edge
  ([systems-combat.md](systems-combat.md) §2, §5): a decoy works by being the loudest thing
  *now*, and this is the one weapon that is not listening. A screen does not turn it, a
  countermeasure does not break it, and a Chorus Call does not either
- Faction-locked: yes. The cone term is one navy's doctrine and not physics, so under any
  other flag the gate would be a tube refusing shots for no reason its own signature could
  explain

The siege hulls — one a navy, and four answers to a wall

Nothing in the roster killed a structure well, and the superweapons are sites rather than
hulls ([factions.md](factions.md)). So a base was a timer: whoever won the field walked in
eventually. These four are how each navy takes a wall down instead, and *only one of them is
a gun* — the bell; the other three are a cutter, a spore, and a song
([systems-combat.md](systems-combat.md) §9, "A weapon that is not a weapon"). All four sit
behind the Slipway and share its line with the five refits
([systems-progression.md](systems-progression.md) §1): a navy building its siege hull is a
navy not refitting its fleet, and that tension is the point.

Furnace (Slipway)

- Role: The cutter. Thermal cutters — the same tool that opens kelp
  ([hazards.md](hazards.md) §4) — turned on plate at 320 m
- SIG: 40 / 55 / — , and **75 while cutting**: above every cruise figure in the roster and
  below a ping. A siege you can hear being prepared, which is the half-minute the defender
  is given
- HYD: 40
- PR: 2 — the Consortium baseline
- Cost: 380
- Build time: 68s
- Berths: 3
- Speed: 32
- HP: 900
- Effect: **100 damage a cycle to a structure and 9 to a hull**, on a 2 s cycle at 320 m —
  the reach is the footprint's, not a preference: a hull is held 278 m off a Bastion, and a
  siege weapon that cannot out-reach that ring cuts air.
  Thirty seconds on a Refinery; ninety-four on a Corvette, which is four Corvettes' worth of
  losing. The cutter is a tool and the gap is deliberate — a siege hull that could also
  fight would be the best line hull in the game
- Faction-locked: yes. A hull that must stand 320 m off a wall for half a minute at SIG 75
  is only fieldable by a navy that brings a Bulwark to stand in front of it; every other
  doctrine would be buying a siege it cannot escort

Blight (Slipway)

- Role: The spore. Seeds a Deepbloom strain on a structure and leaves — the only way a wall
  comes down in this game without a sound
- SIG: 10 / 20 / — (no weapon), and the hull is the loudest part of the operation
- HYD: 45
- PR: 1 — the Commune baseline
- Cost: 300, plus 60 Resonance Crystal — the strain is a Deepbloom strain, so the deep's own
  account pays for it ([economy.md](economy.md) §2, §7)
- Build time: 55s
- Berths: 2
- Speed: 60
- HP: 340
- Effect: **1% of the structure's maximum hull a second for 60 s**, seeded from 350 m and
  reseedable every 45 s. Sixty per cent of the wall and never the last of it: a spore does
  not take a base, it makes one takeable, and something still has to arrive. **The
  structure's SIG never moves while it dies** — every other siege announces itself, and this
  one is a Refinery whose hull is falling with nothing to hear. The counter-play is
  *looking*, which is the one sense this game otherwise never asks for
- Faction-locked: yes. A wall that falls in silence is the Veil's argument and nobody
  else's; under another flag the strain is a damage-over-time with no doctrine behind it

Lure (Slipway)

- Role: The song. The Listening does not knock the wall down — it tells the Drift where the
  wall is
- SIG: 14 / 24 / — , and **55 while singing**. Loud enough to be the reason the fauna came
- HYD: 60
- PR: 3 — on the hull, the Listening's own water
- Cost: 280, plus 50 Biomass — the cohort programme's account, and the lock
- Build time: 58s
- Berths: 3
- Speed: 40
- HP: 560
- Effect: a **60 s song** that doubles what fauna hear from anything within **500 m of the
  point it sang at** ([bestiary.md](bestiary.md) §2's modifier table, with a source, a
  radius and a clock), on a 90 s cooldown. Worth nothing against a base nothing lives near,
  and worth a great deal beside a Drift that is healthy — which is the one siege in the
  roster whose strength is a property of the map rather than of the hull
- Faction-locked: yes (#1582). The Drift it calls renders into the account only the
  Directorate earns at full rate, so the siege pays the navy that sang it; under another flag
  it is a song that feeds somebody else. Locked by its Biomass price alone until #1582

Tocsin (Slipway)

- Role: The bell. An energy gun with 1,400 m of reach that fires only while stationary, and
  stationary it is the loudest thing in the water short of a ping
- SIG: **22 / 55 / —** as cone figures like every Order hull's
  ([systems-echo.md](systems-echo.md) §8), and **88 while firing** — sustained, omni-
  directional in effect because a hull that is not moving has stopped hiding behind its bow
- HYD: 45
- PR: 2 — the Hadron baseline
- Cost: 340, plus 40 Resonance Crystal
- Build time: 62s
- Berths: 2
- Speed: 55
- HP: 340
- Effect: **200 damage a cycle to a structure and 70 to a hull** on a 5 s cycle at 1,400 m,
  and **the gun will not fire while the hull is moving**. Twenty-five seconds on a Sentinel
  Turret from outside anything's reply; thirty on a Corvette against a Corvette's own
  sixteen, so nothing mistakes this for a line hull. Standing still to work already exists
  — a Sower seeds and a Cantus sings that way — but a *gun* gated on it is new, and it is the
  whole hull
- Faction-locked: yes. A gun that announces its navy's position for as long as it works is
  the Order's doctrine stated as a weapon, and an unpriced liability under any other

The line hulls, and the anchor — the fifth wave

Two navies had been fighting with a hull nobody owns. The Order's line hull is the Clarion
and the Directorate's is the Chorister — by doctrine and by price
([economy.md](economy.md) §6) — but the Consortium and the Commune both opened, massed and
died in Corvettes, which is the roster saying that half the game's navies fight the same
way. These two hulls end that, and the third is the Commune's heavy, which is not a heavy.

Nothing below is a new mechanism. Every effect the Bower carries already exists somewhere
else in the simulation; what is new is that one hull carries all three, and that it grows
*someone else's* magazine.

Caisson (Foundry)

- Role: The line hull that cannot hide and has stopped trying. A Corvette with a third more
  plate, a slower drive, and a plant that runs at one volume whether or not it is moving
- SIG: **64 / 64 / +25** — flat, like the Corvette's, because there is nothing aboard to
  throttle. Four above the Klaxon's line and never under it while the drive turns, which is
  the whole hull: [systems-combat.md](systems-combat.md) §11 gives the Consortium +12%
  damage while SIG > 60, and this is the only hull in the roster that is always over it
- HYD: 45 — plate, not sensors
- PR: 2 — the Consortium baseline
- Cost: 170
- Build time: 38s
- Berths: 2
- Speed: 70 (a Corvette's 85, slowed by what it is carrying)
- HP: 560
- Effect: none, and that is the entry. **It carries a Corvette's gun** — 50 damage at 550 m
  on a 1.8 s cycle — and the difference is that a Caisson's 50 is always 56 while a
  Corvette's 50 almost never is: a Corvette firing reaches 53 and stays under the line, so
  the Klaxon's bonus is something other Consortium hulls buy by descending, working or
  standing in a storm, and this one simply has. Silent Running is still available and still
  drops it below 60, which is the trade stated exactly once: **you may have the quiet or the
  12%, never both**
- Faction-locked: yes, and it fails the Clarion test the way the Clarion does. A hull whose
  whole argument is one faction's damage rule reads as a slow, loud, overpriced Corvette to
  the other three — 64 SIG bought nothing, and 560 HP does not pay for it

Reed (Foundry)

- Role: The line hull that wins the fight it chose. Faster, thinner and quieter than the
  Corvette it replaces, with a shorter gun
- SIG: **12 / 20 / +25** — 20 at 100 m/s against the Corvette's 28 at 85, which is the Veil's
  whole argument written out as one row: the Commune arrives at a place the Corvette could
  not have arrived at unheard
- HYD: 50 — the baseline listener's ears, unchanged. The hull's difference is where it is,
  not what it hears
- PR: 1 — the Commune baseline, and one below the Corvette it replaces. "They don't survive
  the deep; they terraform it" ([factions.md](factions.md)): the navy's line hull cannot
  follow a fight under the Shelf, and that is the doctrine rather than an oversight
- Cost: 105
- Build time: 26s
- Berths: 2
- Speed: 100
- HP: 340
- Effect: none. **The Corvette's gun, 130 m shorter** — 50 damage at 420 m on the same 1.8 s
  cycle — so the duel is the same duel and everything the Reed changed is about reaching it:
  it dies in seven shots against a Corvette's nine, and a Corvette that has not closed can
  fire at it from outside its reply
- Faction-locked: yes. The SIG line is the argument: 20 under way is unreadable outside a navy
  whose economy is built to be poor and unheard, and any other doctrine buying this hull has
  bought a Corvette that dies faster

Bower (Slipway)

- Role: The anchor a swarm forms around. Slow, quiet, no gun; a Spore Veil with a drive
- SIG: 10 / 16 / — , and **45 while it is grown out** — the Sower's figure, because a bloom
  is a bloom. It is heard at 18: the cloud it grows suppresses everything inside it and the
  hull is inside it
- HYD: 40, and **5 while grown out** — its own cloud blinds it exactly as it blinds everyone
  else. The anchor is a deaf place, for both sides
- PR: 1
- Cost: 360 — nodules only, for the Sower's reason (#491): the hull that makes a field
  workable may not be priced in what the field yields
- Build time: 66s
- Berths: 3
- Speed: 40
- HP: 620
- Effect: three, all of them borrowed. **Stationary for 30 s it grows out**: a Spore Veil at
  **half radius, 175 m** — SIG ×0.4 and HYD 5 inside it, friend and foe alike, which is the
  structure's own rule and not a gentler one. **It is a nursery within 300 m**, so a Spinner
  regrows a mine beside it and not only inside a veil or by a Bastion; that reach is the
  Bastion's, and it is deliberately wider than the cloud, so the swarm can rearm without
  going deaf. **It welds nothing** — repair is the Consortium's, and a hull that anchored and
  healed would be both navies' heavy
- Faction-locked: yes. It is a Spore Veil with a drive, and only the Commune has a Spore Veil

What the wave decided that the sketches had not. The Caisson's sketch asked for "a third more
SIG and the Klaxon's +12% always lit", and those are two different hulls: a third more than
28 is 37, and 37 never lights anything. The claim that survives is the one that is an
argument — the floor above the line — so the noise is not a third more but two and a third
times more, and the hull is priced for it. And the Bower's clock covers only the cloud: the
nursery runs whether the hull is moving or not, because an anchor that had to be parked
before it could rearm anybody would be a second thing to protect rather than the thing the
swarm forms around.

What this does to the summary table. [factions.md](factions.md)'s *Army* row becomes true in
the roster: the Consortium fields the heaviest hull and the only repair; the Commune the most
mines and the only terraformer; the Directorate the best ears and the only PR-4; the Knights
the longest gun and a cheap way down. Each navy's Foundry hull is an opening and each Slipway
hull is a decision the crystal buys — and every one of the eight is a sentence about sound or
depth, per the editing rules, or it would not be here.

Transcription order, as it was done (#461): the Slipway first (a structure and a `PRODUCIBLE`
row); then the four Foundry hulls, whose effects the simulation already had mechanisms for
(the Precentor's aura is the Cantor's, the Cantus's and the Sower's grant is the Spire's, the
Spinner's magazine is the mine cap's); then the four Slipway hulls, whose weapons
`ttkBands.test.ts` holds to the figures above — in *cycles*, each shot with its cooldown behind
it, which is how the bands above are counted (every cycle in the roster is 1.5× what it was
when the eight were transcribed, per #463, and the seconds above moved with it — the cycle
counts did not); and the Tender last, because repair was the one
mechanism the simulation did not have. Three readings the code had to make where the entries
were silent: a stationary hull under Silent Running is not singing, seeding or welding — quiet
is the off switch, so a Cantus can be stopped without moving it; a Tender welds other hulls and
never its own plate; and a Spinner's grown mine still spends the arming interval per drop, so a
magazine is not a volley. Hull lengths are TUNABLE and not authored here; the Freighter's 160 m is
the roster's longest, and the Bulwark's 150 m was until it.

The mid-tier, and the two navies that had none — the seventh wave

Two hulls, not four, because only two navies have the gap. #531 measured it: `DOCTRINE` named
the **Cruiser** four times — twice on the Consortium's composition and twice on the Knights' —
and it was built 0.0 times by everybody in every scenario, for the role neither navy has a hull
of its own for, the step between the line hull and the rung's. The Directorate's is the
Precentor and the Commune's is not a hull at all, on the Bower's reasoning: many, fast and
fragile does not have a middle.

The wave carries **one idea in two halves**, which is what a wave is for: the roster's guns
learn to read SIG. Acoustic Signature decides detection, resolution, aggro and lock speed, and
until now not one gun was aimed by it — a seeker and a committed creature were the only two
things in the game that took the loudest rather than the nearest. One hull picks *whom* to
shoot by loudness and the other sets *how hard*, and each is its navy's argument rather than a
general rule (systems-combat.md §11.5).

Derrick (Foundry)

- Role: The gun that aims by ear. One heavy shell a cycle, at the loudest enemy in its range
  rather than the nearest — the Klaxon's answer to a fight whose shape it cannot see
- SIG: **58 / 66 / +30** — under the Klaxon's line at rest and over it the moment the drive
  turns. That is the one figure here that is a decision: this hull buys
  [systems-combat.md](systems-combat.md) §11's +12% by being *in* the fight, where the Caisson
  owns it by never dropping below 60 at all. Firing takes it past the active ping's own 95
- HYD: 50 — a Corvette's, and the best ears on any Consortium gun. They are for its player:
  the gun takes the loudest hull in its range, heard or not
- PR: 2 — the Consortium baseline
- Cost: 330
- Build time: 60s
- Berths: 3
- Speed: 50
- HP: 1,050
- Weapon: **105 damage at 700 m on a 3.0 s cycle** — 35 damage a second against the Cruiser's
  40 at 420 nodules. It is the cheaper hull and the weaker gun, and what the difference buys
  is the trigger
- Effect: **it auto-acquires the loudest live enemy in range, not the nearest.** Range bound
  unchanged, every existing filter unchanged, and an ordered target still overrides. So the
  shell goes to the hull that just fired (+25), broke silence (+40), crossed the layer (72) or
  is mining on Overburden (68), and never to the scout standing closest. It is the one gun in
  the roster a player can decline by being quieter than somebody else in its range
- Faction-locked: yes. "A Consortium fight happens next to the Consortium, on purpose"
  ([factions.md](factions.md)) — this is the hull that decides which fight that is. On any
  other navy it would be a targeting convenience; on the loudest navy in the game it is the
  only gun whose own doctrine it can be pointed at

Responsory (Foundry)

- Role: The reply. A gun paid by how loud its target is — the Klaxon's own line read from the
  other side of the water
- SIG: **60 / 78 / +10** — cone figures, as every Order hull's
  ([systems-echo.md](systems-echo.md) §8): 78 ahead, 27.3 on the beam, 7.8 astern, and **35.1
  over the compass**, against the Clarion's 27.9 and the Reciter's 40.5. It idles at the
  Clarion's compass figure and is louder than it under way, which is the shape every Order hull
  has. The firing figure is the Order's and not the hull's — energy replaces a burst outright
  at +10 ([systems-combat.md](systems-combat.md) §11), so it is read from `FACTION_COMBAT`
  rather than listed
- HYD: 50 — the baseline listener's, like every Knight gun. §8's term "changes what a Knight
  emits and never what a Knight hears"
- PR: 2 — the Knights' baseline; depth is a thing they project rather than buy
- Cost: 230
- Build time: 46s
- Berths: 2
- Speed: 62
- HP: 460
- Weapon: **70 damage at 750 m on a 2.6 s cycle**, and **×1.5 against a target whose perceived
  loudness is over 60** — 27 damage a second against the quiet and 40 against the loud. The
  threshold is the Consortium's own, and *perceived* is the whole of the counter-play: it is
  the figure the shooter hears, after the Spore Veil's cut, the thermocline and terrain PF
- Effect: none beyond that gun, and the entry is the gun. Two Responsories facing each other
  read 78 and both strike at 1.5×; beam-on they read 27.3 and neither does — a duel between
  them is decided by heading, which is the Order arguing with itself
- Faction-locked: yes. Any navy could carry a gun that reads a number; only the Order has a
  doctrine that says it must. "Something is speaking. It is discourteous not to reply"
  ([factions.md](factions.md)), and the liturgy of the Answering is what this hull is a
  transcription of

What the wave refused, and why it is recorded. The first sketch for the Order was a hull that
was near-silent until it fired, at a 95 burst. It cannot exist: `firingSigFor` discards any
Hadron hull's own burst and substitutes the energy class's 10, which is SPEC and is why the
Clarion and the Reciter both read theirs from `FACTION_COMBAT` instead of listing one. And a
Knight entry's listed SIG is a *cone* figure, so 8/20 would average 3.6/9 over the compass —
quieter than a Corvette running silent, and the opposite of §8's "a Knight hull is an ordinary
hull with its loudness moved, not a quiet one". The first sketch for the Consortium was a
hull-borne Spore Veil with a minus sign, and the clamp at 100 killed it: an amplifying aura is
worth most against the quiet and nothing against the loud, so the navy that is always over 60
would have paid nothing for a "symmetric" effect — and louder water is worth more to the better
listener, which the Consortium is not.

The carriers — the eighth wave, and the hull that never fires

Four hulls, one a navy, all four behind the rung, and **not one of them carries a gun**. What
a carrier carries is a **flight**: two to five small unmanned craft, built on its own deck and
launched into the water, which fight what the carrier is fighting and nothing else. The
mechanism is one and is written once, in [systems-combat.md](systems-combat.md) §15; the four
entries below differ in what they launch and in what the launching costs them.

The argument is the one the Echo Layer makes about firing. A shot is the loudest thing a hull
ever does — every gun in the roster adds its burst to the hull that fires it
([systems-echo.md](systems-echo.md) §6) — so in this game *shooting is telling them where you
are*. A flight separates those two facts: the craft emit the burst, and the hull that ordered
it is a kilometre away being quiet. Nothing else in the roster does that. A torpedo comes
closest and is spent on one target; a flight is a gun that is somewhere else.

The price is depth, and it is paid by the carrier. **A craft has no depth drive.** It is
launched into the band its carrier is holding and it stays in that band until it dies, so a
carrier that wants its flight in the Abyssal is a carrier that has to descend — and descent
is loud ([systems-depth.md](systems-depth.md) §2). A target that changes band walks out of
the flight's reach, and getting it back costs the carrier the water column. That is the whole
trade: the flight buys you distance on the map and sells you commitment in the column.

Two consequences follow from a carrier having no gun of its own, and both are deliberate.
It cannot defend itself — it has no countermeasure either, because a decoy in this roster is
a thing an armed hull carries — so a carrier caught alone is a 3-berth hull dying quietly.
And its **deck is its fire control**: an attack order given to a carrier is an order given to
its flight, which is what the craft are for.

Gantry (Slipway)

- Role: The loud deck. A yard's gantry crane with a drive under it, launching Sparks that are
  louder than anything else in the water and meant to be
- SIG: 52 / 66, and **+35 at every launch** — the deck opening, §15's transient. The Klaxon's
  line is 60 and this hull is over it under way, which is the Consortium being the Consortium
- HYD: 45 — plate and a crane, not sensors
- PR: 2 — the Consortium baseline
- Cost: 520
- Build time: 95s
- Berths: 5 — three for the hull and one for each craft the deck holds
- Speed: 38
- HP: 1500
- Flight: **two Sparks**, rebuilt one every 45s. The roster's smallest flight, tied with the
  Offertory's two, and its second-hardest craft after the Versicle: 120 HP each at SIG 62
  under way, which is over the Klaxon's line, so a Spark's gun carries the +12% and a Spark
  is the loudest thing on that piece of water
- Effect: none beyond the flight, and the flight is the entry. Two of them shoot at 22
  damage a 2s cycle, which is 22 damage a second against a Corvette's 27.8 — less gun than a
  line hull, from a hull that is not there. What the noise buys is the other half
  ([systems-combat.md](systems-combat.md) §5): a seeker takes the **loudest** thing in its
  cone, so Sparks are what a torpedo aimed at a Gantry hits
- Faction-locked: yes. A flight whose whole argument is being over 60 reads, to the other
  three navies, as two small hulls that cannot stop announcing themselves

Rootstock (Slipway)

- Role: The strike nobody hears. A stolon with a drive: the Rootstock puts out Runners the
  way a plant puts out daughter shoots, and at SIG 4 they are the quietest things in the game
- SIG: 8 / 16, and **+35 at every launch**. The transient is the same for everybody, which is
  the Commune's one loud moment and the tell this navy has to buy silence back from
- HYD: 45
- PR: 1 — the Commune baseline, and the ceiling of what its flight can be launched into
- Cost: 340
- Build time: 70s
- Berths: 7 — the roster's second-largest, after the Succentor's 8, and four of it is the
  flight
- Speed: 55
- HP: 620
- Flight: **four Runners**, rebuilt one every 30s. 70 HP each — a Corvette kills one in two
  shots — at SIG 4 idle and 9 under way, which is under the Glider's floor and under every
  threshold in [systems-echo.md](systems-echo.md) §3 at the ranges a fight happens at
- Effect: none beyond the flight. Four Runners shoot at 14 damage a 2s cycle, 28 damage a
  second together, and the four of them die to one Cruiser cycle. The argument is arrival:
  the shooting starts before the shot at, because nothing heard the approach
- Faction-locked: yes. A SIG-4 hull is the Veil's economy written as a craft, and a navy that
  is not poor and unheard has bought four hulls that die to a stiff current

Succentor (Slipway)

- Role: The deep deck. The precentor's deputy, and the Listening's answer to water nobody
  else can hold: a carrier that sits in the Abyssal and launches its flight into the band it
  is already in
- SIG: 20 / 30, and **+35 at every launch**
- HYD: 60 — the ears the office implies, and the reason it is worth the Directorate's
  listening in the deep rather than anyone else's
- PR: 4 — the Hadal band, the Dredge's water and the doctrine's
  ([systems-depth.md](systems-depth.md) §3). It is the second PR-4 hull in the roster and the
  first whose *flight* is rated for the band with it
- Cost: 300, and 60 Biomass — the cohort programme's account
  ([economy.md](economy.md) §6), because a Treble is a cohort that does not come home
- Build time: 84s
- Berths: 8 — the largest package in the game: a hull and five craft
- Speed: 34
- HP: 900
- Flight: **five Trebles**, rebuilt one every 24s. The roster's largest flight, 90 HP each at
  45 m/s and 12 damage a 2.2s cycle, PR-4 like the hull that built them — very many, cheap
  and slow, which is the navy's whole line
- Effect: none beyond the flight. Five of them make 27 damage a second, and the point is
  where they make it: below the Shelf line a Succentor's flight is the only thing in the
  roster shooting at all except a Dredge and whatever is renting a band
- Faction-locked: yes, and it is the PR-4 rule rather than the price: whatever reaches the
  Hadal band is the Directorate's, or the doctrine is being given away

Offertory (Slipway)

- Role: The two that are brought up. Very few, elite, and launched only at what the hull is
  facing — the Lance's cone, spent on craft instead of a torpedo
- SIG: 18 / 48 cone figures, as every Order entry's are
  ([systems-echo.md](systems-echo.md) §8), and **+35 at every launch**
- HYD: 50 — the baseline listener's. §8's term "changes what a Knight emits and never what a
  Knight hears"
- PR: 2
- Cost: 420, and 40 Crystal
- Build time: 88s
- Berths: 5
- Speed: 58
- HP: 520
- Flight: **two Versicles**, rebuilt one every 60s — the slowest deck in the roster and the
  hardest craft in it: 150 HP, 80 m/s, 45 damage a 2.6s cycle on the energy class, so the
  pair makes 34 damage a second and is the strongest flight there is
- Effect: **the launch is cone-gated.** A craft leaves the deck only into the hull's own
  forward cone ([systems-combat.md](systems-combat.md) §5, the Lance's rule), so an Offertory
  launching is an Offertory facing the fight — at its loudest, in the quarter that matters.
  A rebuild is 60s, so a Versicle lost is a minute of a hull that has nothing else
- Faction-locked: yes. The cone is the Order's alone, and a launch gated on it is a rule no
  other navy has the physics for

The craft

Nobody builds these: they have no price, no yard and no cell on the command card, and a
commander never orders one. A deck builds them, a carrier launches them, and they take their
orders from the hull that launched them ([systems-combat.md](systems-combat.md) §15).

**The flight is paid for on the population cap, and it is paid for once, in advance.** A
carrier's berths are three for the hull and one for every craft its deck can hold, so a
Succentor is eight berths the day it is queued and a craft in the water is zero
([economy.md](economy.md) §10). That keeps the promise
[roster-plan.md](roster-plan.md) §7 makes about the Echo pass — forty berths a commander is
forty entities' worth of water, whatever fills them — which a flight priced at nothing would
have been the first thing in the roster to break.

| Craft | Carrier | SIG (idle / cruise) | HYD | PR | HP | Speed | Gun | Length |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Spark | Gantry | 40 / 62 | 20 | 2 | 120 | 70 | 22 at 350 m, 2.0s | 20 m |
| Runner | Rootstock | 4 / 9 | 20 | 1 | 70 | 95 | 14 at 300 m, 2.0s | 14 m |
| Treble | Succentor | 8 / 14 | 30 | 4 | 90 | 45 | 12 at 320 m, 2.2s | 16 m |
| Versicle | Offertory | 20 / 50 | 20 | 2 | 150 | 80 | 45 at 500 m, 2.6s | 22 m |

Three readings the table does not make obvious. A craft **hears**, at 20 to 30, which is poor
and is not nothing: a flight standing off a carrier is four listening posts its owner did not
have, and that is as far as a carrier scouts — the tether is 1,200 m and a craft does not
leave it. A craft's gun is short, 300 to 500 m against a line hull's 550, so a flight closes
to inside the range of anything it attacks. And a craft's endurance is 120 s in the water,
which is what stops a carrier accumulating a fleet: the cell runs out, the craft sinks, and
the deck starts a rebuild it was already going to need.

What the wave decided that the sketch had not. Three things, all of them the same decision
made three times — that a carrier is a *place where shooting happens* and not a hull that
also shoots.

- **No gun on any of the four.** The first sketch gave each carrier a light gun for
  self-defence, and it makes the flight decoration: a 3-berth hull with a gun and two craft
  is a mid-tier with a bonus, and every one of the arguments above collapses into "more
  damage per berth". A carrier that cannot fire is a carrier whose whole state is *where its
  flight is*, which is the thing being designed.
- **Capacity is what is in the water, not what is in the shed.** A deck holds its number
  between what is aboard and what is flying, so a full flight rebuilds nothing and a craft
  lost starts the clock. The endurance figure and the rebuild figures are sized against each
  other: 120 s of endurance against a 24–60 s rebuild is a deck that can just sustain its own
  capacity and can never exceed it.
- **The flight takes no orders.** A craft is the player's, counts as theirs, and is refused
  every order in the book — exactly as a hull in a hold is (`Match.owns`,
  [systems-echo.md](systems-echo.md) §3). You order the carrier; the flight is what the
  carrier does. The alternative is five more hulls a player micromanages, which is a
  different hull entirely: a squadron with a tender attached, and nothing to do with where
  the shooting is.
- **The berths are paid in advance, by the carrier.** A craft costing a berth as it launches
  would ground a flight whenever the army was full — the deck's own capacity is the honest
  place to charge it, and charging it there is what keeps forty berths worth forty entities.

The role line — what a newcomer reads on the card

Every hull's block above opens on a **Role**, and most of them are arguments: *The lie*, *The
song*, *The ears on the move*. They say why the hull exists to someone who already knows the
roster. A first-time commander resting the pointer on `WVR 150` needed what it does, and the
hint line gave a name and a price only (#1886). So each hull also carries one **role line**,
written to be acted on in [ui-ux.md](ui-ux.md) §10.5's register: what the hull does, in plain
words, with any number in digits and its unit, save a multiple or a single target, which may
read as a word (*twice*, *one of your hulls*). It follows the name and the price on the hint
line ([ui-ux.md](ui-ux.md) §9) as its own clause, the first one a narrow window drops.

Every figure in it is the stat block's own, and the line is no place to tune one: a block that
moves takes its line with it. `UnitStats.role` in `packages/shared/src/units.ts` copies this
table, and `units.test.ts` holds every row to it and names the constant behind each figure,
so a constant that moves without its row fails the build. A craft is never on the card, and
its line is here so that every hull has one.

| Hull | Role line |
| --- | --- |
| Light Scout | Fast, quiet scout with a light gun. |
| Corvette | Line warship: a 550 m gun and torpedoes. |
| Cruiser | Slow, tough warship: a 900 m gun and torpedoes. |
| Abyssal Submersible | Deep warship: PR 3, with a gun and torpedoes. |
| Harvester | Gathers resources and carries them to a Refinery or your Bastion. |
| Chorister | Cheap hull, built in numbers to picket and screen. |
| Clarion | Line warship: a 700 m gun and torpedoes, loudest ahead. |
| Tender | Repairs one of your hulls within 300 m at 15 HP/s. |
| Bulwark | Very tough, slow warship: an 800 m gun to hold a line. |
| Spinner | Carries 4 mines and lays them silently. |
| Sower | After 20 s stopped, gives your hulls within 400 m +1 PR. |
| Precentor | Gives your hulls within 500 m +10 HYD, so they hear further. |
| Dredge | PR 4 warship: survives at the crystal field, 2,400 m down. |
| Cantus | After 10 s stopped, gives your hulls within 300 m +1 PR, and is loud while it does. |
| Reciter | Fragile 1,000 m gun, very loud toward what it faces. |
| Freighter | Tough, loud transport that carries 6 berths of hulls. |
| Drifter | Quiet, fast transport that carries 2 berths of hulls. |
| Verger | PR 3 transport that carries 4 berths of hulls deep. |
| Antiphon | Transport for 3 berths; hulls it lands get +1 PR for 20 s. |
| Beacon | Pings active sonar every 20 s by itself. Loud. |
| Glider | Fast scout that can coast with its engine off, near silent. |
| Acolyte | Listening hull that hears best while stopped: HYD 85. |
| Herald | Fast scout: quiet moving away, loud toward what it faces. |
| Broadside | No gun: 4 torpedoes, then rearm at a Bastion or Foundry. |
| Weaver | Lays 3 decoys that sound like a hull at SIG 45 for 25 s. |
| Thurible | PR 3 hull whose depth charges burst above it, at hulls overhead. |
| Lance | 1 torpedo, fired only at what the hull is facing. |
| Furnace | Siege hull: cuts structures at 320 m; weak against hulls. |
| Blight | Siege hull: silently rots a structure from 350 m. |
| Lure | Siege hull: for 60 s, fauna hear all within 500 m twice as loud. |
| Tocsin | Siege gun with 1,400 m reach; fires only when stopped. |
| Caisson | Tough line warship, as loud stopped as moving. |
| Reed | Fast, quiet line warship with a 420 m gun. |
| Bower | After 30 s stopped, grows a 175 m cloud that hides and deafens all inside. |
| Derrick | Heavy 700 m gun that fires at the loudest enemy in range. |
| Responsory | Gun that deals 1.5× damage to targets louder than SIG 60. |
| Gantry | Carrier: launches 2 loud Spark craft. |
| Rootstock | Carrier: launches 4 near-silent Runner craft. |
| Succentor | PR 4 carrier: launches 5 Treble craft in deep water. |
| Offertory | Carrier: launches 2 Versicle craft toward what it faces. |
| Spark | The Gantry's craft: a loud, short-range gun. |
| Runner | The Rootstock's craft: near silent, with a light gun. |
| Treble | The Succentor's craft: PR 4, with a light gun. |
| Versicle | The Offertory's craft: tough, with a heavy gun. |

Design notes

- Numbers are prototyping intent. Exact costs and timings are tuneable.
- **HYD is a flat hull property.** Silent Running changes what a unit *emits* (SIG), never
  what it *hears* — throttling engines does not unplug the hydrophones. Anything that
  modifies listening does so as an explicit HYD modifier (the Cantor's dome, and the
  Acolyte's own second figure, which is keyed on the hull being stationary and not on any
  posture it has chosen — a silent Acolyte under way still hears 60), so the
  detection formula keeps exactly two listening-side inputs: distance and HYD.
- **The Knights have a hull now, and it is solved from the multiplier rather than beside it
  (issue #401).** Directional signature is spec'd in systems-echo.md §8: a Knight hull's listed
  SIG is its **cone** figure, and the compass average of the term is 0.45, so a Knight entry
  runs roughly 2.2× a comparable hull's SIG for the two to balance. The Clarion is that entry —
  62 against a Corvette's 28, which the term returns to 27.9 over the circle — and the figure
  is derived in code from `DIRECTIONAL_COMPASS_AVERAGE` rather than transcribed, so a sector
  table that ever moved would take the roster with it instead of leaving the faction quietly
  mistuned. **Anything else flying Knight colours is still a generic hull with the term
  applied**, and its cone figure is therefore *low* for the faction; the seven Order mission
  literals field exactly that and say so, and each is its own decision to make later.
- **The Directorate's listening doctrine is carried by numbers, not a special case.** Their
  native hull owns the highest mobile HYD (85) and their Cantor raises allied HYD in an
  area. The "passively detect one tier higher" phrasing in systems-echo.md §8 is realised
  through these HYD values — a separate tier bonus would be a second lever for the same
  effect and harder to balance.
- Every unit lists SIG and PR so designers can simulate detection interactions without needing full gameplay code.
- **Hull length is a stat, not a drawing detail.** `hullLengthM` lives in
  `packages/shared/src/units.ts` because both sides need to agree on it: the renderer draws
  the silhouette at that length, and the simulation keeps hulls from occupying the same
  water using half of it as a radius. A hull that looked one size and collided at another
  would be a bug nobody could see. Formation matters acoustically — a stack of hulls at one
  coordinate would be a single acoustic position, and the Echo Layer would report it as one.
- Combat hulls carry prototype weapon stats in `packages/shared/src/units.ts` (damage,
  range, cooldown) so the scaffold's combat loop can run; the doc-authored number is the
  firing-burst SIG, which is the design-relevant one. Damage figures are TUNABLE within
  the time-to-kill bands of [systems-combat.md](systems-combat.md) §9, which is the combat
  spec of record; the current numbers predate it and are due a retune.
- **A price is three accounts, and the roster says which a hull uses.** `cost` is Nodules;
  `crystalCost` and `biomassCost` are the other two, present only where a hull is locked to
  them, and `packages/shared/src/economy.ts` is the one place they become a sum and the one
  rule for spending it — the server, the commander AI and the command bar all read that sum
  and never the columns (economy.md §8). Biomass is the cohort programme's account
  (economy.md §6): the Chorister is priced in it and locked by nothing else, and the
  Precentor, the Dredge, the Acolyte, the Verger, the Thurible and the Lure are priced in it
  and locked besides (the last four since #1582, below). The Abyssal
  Submersible is not — it is the crystal-locked deep hull and stays priced as one.
- **The cohort hull is the Chorister, and the decision is recorded here so it can be
  overruled in one place (issue #352).** economy.md §6 called the Directorate "cheapest per
  unit" while the Submersible, at 260 and 80 Crystal, was the faction's only hull and the
  second most expensive in the game. Both sentences were true about different hulls, and the
  roster lacked one of them; the alternative — reading §6 as *cheapest per point of value* —
  would have left factions.md's "very many, cheap, slow" and campaign.md §6's "cheap
  expendable units" describing a navy with nothing cheap in it. Three calls inside that one:
  - **Nobody's by lock.** The four signature structures carry a faction lock; this hull does
    not. The rendering-contract rate (30%) already makes it the Directorate's — a Draymaw pays
    them a Chorister and pays anyone else a third of one — so a lock would be a second lever
    for an effect the rate carries, exactly as a tier bonus would be for HYD (above). **The
    Clarion is the one hull that does carry a lock, and the two cases are different in kind
    rather than in degree** (issue #401): a Chorister's price is legible to anyone who reads
    it, while a Clarion's stat line *cannot be read at all* outside the Order. Its 62 is a
    cone figure, and §8's first exclusion makes the cone "one navy's doctrine, not physics" —
    so another navy's Clarion would emit 62 in every direction and be the loudest hull in the
    game with nothing bought for it. The lock is not protecting a balance number; it is
    refusing to sell an entry that means nothing once it leaves the faction it was solved
    for. `Match.produce` enforces it server-side, exactly as `Match.build` enforces the
    structures', and the command bar mirrors it rather than owning it.
  - **PR-2 on the hull, not 3.** A PR-3 hull at 30 Nodules would sell the Abyssal band to any
    navy with a rendering contract, and economy.md §7 makes going deep a decision somebody
    pays for. The Directorate's baseline lifts it to 3 for free, which is what "born to it"
    is supposed to buy them and nobody else.
  - **Priced at one Draymaw, not one Hollow.** Twenty Biomass is the mid-water grazer the
    skirmish Drift seeds fifteen of; at thirty-five, a healthy map would carry perhaps a
    dozen renderings' worth of hull at a time, which is not "very many". Under a strained
    region a Draymaw pays 16.5 and falls short, so the guard-rail bites at the first hull
    rather than the tenth.
- **The Chorister is the one hull the price still locks (#1582).** The Acolyte, the Verger,
  the Thurible and the Lure took the Chorister's rule when they were written, and each carried
  no lock. Two things ended it. The price stopped being a lock once a second navy earned
  Biomass: bloom-share pays the Commune into the same account
  ([systems-flora.md](systems-flora.md) §6). And the rule left the Directorate four hulls of
  its own against everyone else's ten, the gap [roster-plan.md](roster-plan.md) §1 exists to
  close. Each of the four is an argument about the Directorate's depth or its ears: the
  Acolyte's stationary tier, the Verger's descent, the Thurible's charge set *up*, the
  Lure's Drift rendering into the full-rate account. So each is now locked. The Chorister
  stays open: it is the cohort hull every navy can fall back to, and the Commune's doctrine
  names it (#582). The other three navies' models of the four, from #1438 to #1441, stay
  on disk and are loaded by nothing ([models-plan.md](models-plan.md) §3.4).

---

Playtest plan — SIG/PR interactions

Goal

- Validate that SIG and PR mechanics create meaningful trade-offs across biomes and that active sonar, silent running, and depth commitment behave as intended.

Method

- Run deterministic simulation matches with instrumented logging (timestamped events: SIG changes, detection events, resolution tier changes, echo mark creation, pressure attrition ticks).
- Repeat each scenario 10 times to capture variance.

Scenarios

Scenario 1 — Scout Ambush

- Map: Kelp Forest (PF 0.55) vs Open Mid-Water (PF 1.0)
- Setup: Pelagia Light Scout (silent-run approach) vs single Corvette patrol.
- Measure: Time-to-detection, resolution tier at first contact, survival of scout, echo marks usage.

Scenario 2 — Depth Raid (PR mismatch)

- Map: Abyssal rim with trenches (PF 1.6)
- Setup: Consortium cruiser + Baffle Barge attempts descent against Directorate Abyssal Submersible defensive patrol.
- Measure: Pressure attrition occurrences, time-to-retreat (ascent), resource captured vs lost.

Scenario 3 — Ping Timing Test

- Map: Mid-Water open
- Setup: Controlled active sonar pings at varying distances and timings before an assault (ping at T-5, T-2, T-0)
- Measure: Allied accuracy bonus effectiveness, enemy reaction time, cost in counter-detection (number of enemy units alerted inside 2,400 m), fauna aggro events.

Scenario 4 — Economy Noise Curve

- Map: Resource-rich shelf
- Setup: Compare two economies: Pelagia quiet harvesters vs Consortium noisy refineries; measure resource per minute, detection incidents, and echo mark footprints over a 10-minute run.
- Measure: Resource efficiency per detection event; correlation of noise with fauna-driven event variance.

Metrics (collected per run)

- Detection events (count) by scenario and tier
- Time to first Tier-2 and Tier-4 contacts
- Units lost to combat vs units lost to pressure attrition
- Resources gathered and net lost due to attrition / interception
- Echo marks created and their subsequent use (re-scans, traps)
- Fauna aggro events triggered (counts and casualties)

Success criteria

- SIG produces predictable tier transitions (qualitative match to expected thresholds).
- PR advantages enable strategic depth play without being overwhelmingly decisive (no >75% win-rate advantage in single-run tests).
- Active Sonar remains high-cost high-reward: pings should convert local information to a decisive advantage only when used with timing.

Notes for testers

- Log format: CSV with fields [timestamp, event_type, actor, SIG, PF, HYD, distance, tier, result]
- Include a short narrative after each run capturing surprising emergent behaviour.
- Use consistent random seeds for reproducibility where applicable.

---

Next steps

- Done (#461): the rung and the eight faction hulls above are transcribed — the Slipway, the
  four Foundry hulls, the four Slipway hulls, the Tender last
- Done (#501): the four transports above and the hold they carry, the first wave of
  roster-plan.md (#495), which sketches a full line per navy; the scouts are the second
- Done (#509): the two line hulls and the anchor above, the fifth wave — with which the Line
  row and the Heavy row are full, the matrix has no empty combat cell, and no navy opens in
  a hull nobody owns. The commons are wave 6's decision
- Done (#838): the four carriers above and the flight they launch, the eighth wave — the
  first hulls in the roster with no gun at all, and the first entities in the water that a
  yard did not build. The commander is #839 and the models are #840
- Done (#510): wave 6 read the harness and **kept** the Light Scout, the Corvette and the
  Cruiser. What a common hull means now is settled rather than open: it is the floor a
  production cycle falls through to when it cannot afford the doctrine's next entry, and the
  one hull available for a role a navy's own roster does not fill. Not a surplus market —
  nothing is priced at a premium and no yard sells them — and not dead weight either. See
  roster-plan.md §8 for the four readings that decided it, including the Cruiser, which two
  navies name four times between them and nobody has ever built. Who *sells* them is
  designed in mercenaries.md (#543): the moorages, a game-controlled party that hires the
  commons out under no flag, in skirmish rooms and never in the campaign. The bars do not
  change, and the build waits for release (ROADMAP.md, under Later)
- Done (#1785): the five refits of systems-progression.md (#462), as producibles on the
  Slipway's line, which #461 built
- Grow the TTK band test a rank-3 row per band, the guard-rail systems-progression.md §4
  sets for rank, which #1785 built
- Done: per-unit HYD values are authored in the stat blocks above and transcribed into
  `packages/shared/src/units.ts`
- Done: `tools/echo-sim` runs these stats through the shared detection model
  (`@echoes/shared`) for fast threshold iteration

Related

- systems-echo.md — detection math and Echo Marks
- systems-depth.md — PR and depth behaviour
- systems-progression.md — refits bought on the Slipway's line, and the rank a hull earns
- roster-plan.md — the second expansion: a role matrix per navy, in eight waves
- mercenaries.md — the moorages, who hire the three commons out under no flag
- glossary.md — authoritative definitions
