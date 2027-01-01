# The Four Powers

**Glossary:** See [Glossary](glossary.md) for authoritative term definitions (SIG, PF, HYD, PR, Resolution Tiers, Active Sonar, Silent Running, Echo Marks).

Every faction in the Rift is defined by four things: **what they need, what they fear, what they refuse, and what they'd never admit.** A faction that only has aesthetics is a skin. A faction with all four is a culture.

Each is also anchored to one axis of asymmetry — their relationship to **sound** (see [systems-echo.md](systems-echo.md)) and to **depth** (see [systems-depth.md](systems-depth.md)) — so that their mechanics and their politics are the same argument.

---

## What a superweapon is

Each power has one. None is built — they appear in `packages/` only as comments recording their
absence, and the mission documents that have wanted one have approximated it on the world's
clock rather than transcribing it ([mission-the-dome.md](mission-the-dome.md) §13,
[mission-second-chord.md](mission-second-chord.md) §13). So this section is the design being
settled *before* the transcription, which is the cheap moment to settle it (#438).

The earlier drafts were each a sentence, and two of the four sentences decided matches. A spore
mass that blinded every hydrophone across a vast radius for twenty-five seconds, and a lattice
that put everything caught at Tier 0 for twelve, were both *executions* in a game whose entire
skill expression is knowing — the Bloom Surge entry said so itself. The Chorus Call cost
"nothing but cooldown". None of that survives. **A superweapon here is a hazard the commander
fires** ([hazards.md](hazards.md), "The lifecycle"): it has the same four phases weather has,
and it is held to the same rule that an unannounced effect teaches a player the map is
arbitrary rather than dangerous. Six things are true of all four:

1. **It fires from a site the enemy can find.** A stabilised vent, a seeded Veil, a Cantor, a
   paired lattice — a thing on the map, a contact like any other, named at Tier 3. No
   superweapon is fired from the commander's chair at a point of the commander's choosing.
2. **It announces itself before it lands.** Every one has a charge at a stated SIG for a stated
   window, and the window is at least what the slowest hull needs to leave the effect. The
   Lance's is the loudest sound short of the Second Chord; the Surge's is a bed the whole rim
   can classify; the Awakening's charge *is* the weapon; the Collapse rings for ten seconds down
   a corridor built to carry.
3. **Its radius is drawn.** For the firer as a preview before commit, in the manner of the
   ping's rings ([ui-ux.md](ui-ux.md) §6), and for every player who has classified the site,
   from the first tick of the charge. The Surge's cloud is light rather than sound and is
   therefore public outright, like a Lampfry shoal ([bestiary.md](bestiary.md) §4).
4. **Its duration is seconds a hull can act inside of, and the floor is Tier 1.** No superweapon
   takes a hydrophone to Tier 0. [systems-echo.md](systems-echo.md) §4's design note — *the
   player should always know that something is happening* — is a floor every one of these
   stands on, not a preference two of them used to override. Twelve and fifteen seconds of
   knowing *that* and not *what* is dread. Twenty-five seconds of nothing was a loading screen.
5. **It is priced in the faction's own currency.** The Lance spends a vent, the Surge a Veil,
   the Call a Cantor's dome, the Collapse a lattice — each the thing that faction's doctrine is
   made of, and each a thing the enemy can see was spent. Nothing costs only cooldown.
6. **Where it blinds, it blinds both sides.** The Surge and the Collapse deafen the firer's
   hulls inside the radius exactly as they deafen everyone else's — the Spore Veil's trade,
   scaled up ([systems-echo.md](systems-echo.md) §8). The faction that fires one has decided it
   is fine with that; that decision is what the button is for.

The entries below are the four, in those terms. The two that were already bounded — the Lance
warned the whole map from the moment it charged, and the Awakening never steered what it
summoned — kept their shape and gained their numbers. The two that were not were redesigned.

---

## ⛏ Bathyarch Consortium

**"Pressure is a cost. Costs can be financed."**

### Identity

An industrial megacorporation that became a government by accident and has never acknowledged the promotion. Founded 19 PC as a vent-field concession, the Consortium now controls the Rift's thermal grid, its freight corridors, and — through **debt-berth** contracts — roughly 40% of its population.

They are not villains in their own telling. They are the reason there is a Rift civilisation at all. They built the hulls. They ran the air. When Halvard crushed in 14 PC, it was Consortium salvage that recovered the bodies, and they are still, two centuries later, extremely willing to bring that up.

### Governance

The **Ninth Board** — eleven seats, rotating chairs, brutal internal politics. Currently chaired by **Executor Odile Varr-Kest** (see [characters.md](characters.md)).

Item 9 of every Board agenda has been permanently classified for 126 years. It concerns the Mouth. Four Board members have read it. Varr-Kest is one.

### The crisis

**Ninefold Vein is dying.** The founding field, the one on the corporate seal, entered terminal decline in 209 PC. Internal actuarial projection: **eleven years to insolvency** without a new field. The Consortium is not fighting for dominance. It is fighting because the alternative is orderly dissolution, and there is no orderly way to dissolve the entity that owns everyone's air.

### Doctrine — *The Klaxon*

Stealth is a rounding error. Consortium units are the loudest in the game and are built to survive being heard. **+12% damage while SIG > 60.** They advance behind **Baffle Barges**, absorb the alpha strike, and out-repair the exchange.

- **Playstyle:** heavy economy, slow armoured pushes, best repair and static defence, weakest early aggression
- **Depth:** PR-2 baseline, cheapest refits — they buy their way down
- **Weakness:** enormously telegraphed. A Consortium push is audible for four minutes before it arrives. Fauna love them.

### Visual Identity

Blocky, riveted, over-engineered. Steel, tungsten, hazard yellow, rust bleed. Everything is stencilled with an asset number. Hulls are *repaired*, never replaced — Consortium units are visibly patchworked, older armour showing through newer plate, and rust runs from every seam, aft on a hull and down on a yard. Whatever lifts, digs, opens or fires is in worn yellow, chipped to the steel at its edges. The plate is matte. A hull's own lamps light its paint, so one that runs silent goes dark, paint and all. Silhouettes read as **rectangles and cylinders**: no curve unless a pressure vessel demanded it.

**Palette:** `#F2B233` hazard amber · `#8C8378` iron grey · `#3D2B1F` oxide brown · `#0E1418` hull black

### Superweapon — **Thermal Lance**

Redirects a stabilised vent's full geothermal output into a sustained cutting beam. Perfectly
on-brand: *unstoppable, and it warns you*.

- **Site:** a vent the Consortium has stabilised ([hazards.md](hazards.md) §1) — a hazard site
  every player has had drawn since the first second of the match.
- **Charge:** **10 s** at **SIG 95**, omnidirectional, from the vent — the ping's figure, and
  Track to every listener in 2,400 m of open water. The beam's line is fixed at commit and is
  drawn, for the whole charge, for everyone who has the vent classified.
- **Effect:** a beam up to **1,500 m** long and **60 m** wide, held for **10 s**: **120 damage
  per second to structures, 40 to hulls.** A Corvette that stands in it for the full channel is a
  Corvette that has died; one that takes two seconds to step out of it has paid 80. A Bastion
  cannot step out of anything, and 1,200 off 5,000 is the argument for the Lance's range being
  the build radius: it reaches what was built within reach of the vent, and nothing else.
- **Price:** the vent is spent — it drops out of stabilisation, returns to its natural cycle,
  pays no draw, and must be stabilised again, which is a Consortium hull standing in the vein
  band being loud ([economy.md](economy.md) §2). **300 s** before the same vent can be fired
  again.
- **Counter-play:** kill the stabilising hull during the charge, or step out of a line you can
  see. The Klaxon does not sneak; it never claimed to.

### What they'd never admit

The Board knows the debt system is indenture. They have modelled the alternative. The alternative kills more people. They have decided they can live with being the villain of a story where everyone survives.

---

## 🌿 Pelagia Commune

**"We do not own the bloom. We are part of it."**

### Identity

A bio-radical agricultural collective born in 33 PC when the kelp plateaus refused Consortium grain-debt terms. Two centuries later they feed the Rift — the *only* pleasant food in existence comes from Commune plateaus — and this makes them simultaneously beloved, indispensable, and militarily contemptible.

Their technology is grown, not built: algae reactors, chitin composite hulls, muscle-driven propulsion, symbiotic sensor organisms. A Commune vessel is closer to a domesticated animal than a machine, and the crew's relationship with it is correspondingly strange to outsiders.

### Governance

Direct-democratic **bloom-collectives**, coordinated by a rotating **Tidespeaker** with almost no unilateral authority. Currently **Tidespeaker Ysolde Marr**, who is the most popular person in the Rift and cannot order anyone to do anything.

The Commune's structural weakness is its virtue: it genuinely cannot mobilise quickly, because mobilising requires everyone to agree.

### The crisis

**Deepbloom.** In 204 PC the Commune proved engineered algae can seed at 2,200 m. This is the single most important scientific result in two centuries — it means habitable depth can be *manufactured* rather than inherited. It also means the Directorate's monopoly on the deep has an expiry date, and the Directorate has said, in writing, that a second seeding is an act of war.

The Commune intends to seed again. They consider this gardening.

### Doctrine — *The Veil*

Lowest SIG in the game. Harvest at 18 SIG where others harvest at 50. Silent Running costs them only −20% speed. They win by being where you aren't and by out-economying you in ground you didn't think was worth contesting.

- **Playstyle:** fast, stealthy, high-mobility, strong economy, poor direct engagements
- **Depth:** PR-1 baseline, terrible refits — but **Deepbloom structures slowly convert Abyssal tiles into habitable ones**. They don't survive the deep; they *terraform* it
- **Weakness:** loses any fight it didn't choose. A Commune army caught in the open by Consortium heavies simply dies.

### Visual Identity

Organic, curved, asymmetric in detail. Chitin and algae composite in deep green-teal, veined with living bioluminescence that **pulses with the unit's health** — a wounded Commune unit visibly dims. Bodies grow in dark bands, each climbing to a pale lip, and a growth ring is a thin line of bone on them, or a dark segment where it is broad. A fin that lies flat is a veined leaf with a pale rim. The quiet navy is matte all over: nothing on it mirrors a light. Nothing is painted; colour is pigment, and pigment is alive. Silhouettes read as **leaves, seed-pods, and swimming things**.

**Palette:** `#1FA67A` algae teal · `#8FE36B` bioluminescent green · `#E8F0A3` spore pale · `#0B241E` deep chlorophyll

### Superweapon — **Bloom Surge**

A Spore Veil that ripens and bursts. It does no damage. It takes the *what* out of a circle of
water for fifteen seconds and leaves the *that*, in a game built entirely on knowing — and it is
the Veil's own trade, scaled up: it hides them from you and you from them, and the Commune is
fine with that.

- **Site:** a seeded Spore Veil ([units.md](units.md)) — a structure, 450 nodules and 90 s to
  grow, and a contact named at Tier 3 like any structure.
- **Charge:** **20 s** of ripening — the hazard framework's warning window, sized so the slowest
  hull in the roster can leave the largest plume ([hazards.md](hazards.md)) — with the bed at
  **SIG 45**, the loudness of a working harvester, and the cloud visibly swelling. Everyone who
  has the Veil classified sees the 1,200 m it will fill.
- **Effect:** the cloud fills **1,200 m** for **15 s**, and every hydrophone inside it — friend
  and foe — is capped at **Tier 1**. You know something is there. You do not know where, what, or
  how many, and without a bearing there is no torpedo to launch and no attack to order. A gun
  still fires on what comes into its range ([systems-combat.md](systems-combat.md) §4). The cloud
  is light, not sound, so its edge is public and drawn for every player, exactly.
- **Price:** the Veil is consumed, and with it the 350 m of concealment it was giving. The
  Commune's own hulls inside are as deaf as anyone's. The floor on a second Surge is a second Veil:
  110 s and 450 nodules.
- **Counter-play:** it ripened for twenty seconds in a circle you were shown. Leave it, or hold
  the edge and wait fifteen. Against a Directorate player it is no longer an execution; it is a
  quarter of a minute in which the best ears in the Rift are ordinary, at a place and time they
  were told.

### What they'd never admit

They rank each other by plateau altitude, exactly like everyone else, while formally denying that depth-status exists. And a growing minority faction — the **Deepbloom radicals** — believe the Rift should be terraformed whether the Directorate consents or not. That's a war of conquest with a botanist's vocabulary, and Marr knows it.

---

## 🦑 Abyssal Directorate

**"The deep does not need to be survived. It needs to be answered."**

### Identity

Authoritarian trench-dwellers descended from the 52 PC **Deep Cohort Programme** — settlers who chose germline modification over hull engineering. Eight generations later they are not quite the same species. Larger hearts, restructured haemoglobin, collapsible ribcages, tapetum-backed eyes. They are the only humans who can walk out of an airlock at 3,000 m and simply *live*.

They are also the Rift's most functional society. No debt. No wage. Universal housing, medicine, and purpose. Directorate citizens are measurably healthier and report higher life satisfaction than anyone else in the Rift — and none of them chose any of it. You are assigned a cohort at birth, modified for a depth band, and you belong to it.

**This is the uncomfortable fact the game refuses to resolve.**

### Governance

The **Undermarshalcy** — a military-theocratic command structure headed by **Undermarshal Setha Korrin**. Beneath her, the **Cantorate** manages the Deep Choir: the state religion of *attending* to the Mouth.

### The crisis

Korrin has read the dream transcripts. All 6,000 pages, collected from crews stationed near the Mouth since 88 PC. The Directorate has never published them.

In 213 PC the Mouth's cycle shortened from 43 hours to 39. The transcripts predicted this. They predicted it in 96 PC. Korrin's problem is not military. It is that she now believes the Choir is not a metaphor, and she cannot say so without shattering the Cantorate's careful position that the Mouth must be attended, never understood.

### Doctrine — *The Listening*

Best hydrophone ratings by a wide margin — Directorate units detect one resolution tier higher than anyone else. Their **Cantors** project 1,200 m listening domes. They know first, and they arrive in numbers.

They also **harvest fauna** for Biomass, and fauna are drawn to noise — *your* noise. The Directorate is structurally rewarded for letting you be loud near their ecosystem.

- **Playstyle:** swarm tactics, cheap expendable cohorts, superb information, slow units, poor micro-intensive play
- **Depth:** **PR-3 baseline, no refit needed.** Free access to the map's richest third
- **Weakness:** **shallow water poisons them.** −20% speed and −15% HP above 400 m. The Rift's most feared army can be beaten by refusing to descend.

### Visual Identity

Spiked, insectoid, chitinous. Abyssal shell in bruise-black and deep violet, shot through with **red biolights** arranged in the asymmetric patterns of real deep-sea photophores. A hull is armoured in plates that lap, each flaring to a pale lip over the next, its after corners drawn out to points. Units look *grown* and *disciplined at once* — organic forms in rigid military formation. Silhouettes read as **crustacean, segmented, many-limbed**. Symmetric in body, never in detail; everything is regimented.

**Palette:** `#7A1B2E` abyssal red · `#2D1B3D` bruise violet · `#0A0710` trench black · `#C2465E` biolight crimson

### Superweapon — **Trench Awakening**

A sustained infrasonic call that summons the Rift's fauna. The Directorate does not control what
arrives, and it does not choose where it arrives either — it chooses where to stand. They simply
know, better than anyone, what it will do when it gets there.

- **Site:** a Cantor. The call is sung, and a singer is somewhere.
- **Charge:** there is none apart from the weapon, because the weapon *is* an announcement:
  **30 s** at **SIG 80**, omnidirectional, Track to everything in earshot. Every listener who
  classifies the singing Cantor sees the ring the call reaches — the range at which the map's
  creatures hear it at Commit.
- **Effect:** the call is weighted **×3** to fauna, as a ping is ([bestiary.md](bestiary.md) §2),
  and the Directorate's own ×0.4 does not shield the singer — a call is meant to be answered.
  Every creature that hears it at Commit closes on the Cantor, at its own speed; a Sounder in its
  corridor answers as it answers a ping ([bestiary.md](bestiary.md) §4). When the call ends, what
  arrived attacks the loudest thing it can hear, which is whoever is fighting there. The ladder
  is deterministic and every commit has its tell ([bestiary.md](bestiary.md) §8), so the
  Awakening is an argument about the ladder rather than a roll of it.
- **Price:** the Cantor's dome is withdrawn for the call and for **60 s** after it; the Cantor is
  Track to every hydrophone in 2,400 m for the thirty seconds; and it cannot call again for
  **180 s**. What it summons does not distinguish cohorts from concerns once the singing stops.
- **Counter-play:** kill the singer, or be quieter than the Directorate when the animals arrive
  — which, against the loudest navy in the game, is the whole of the Directorate's plan.

### What they'd never admit

The Cohort Programme has a failure rate. Roughly 8% of each generation cannot adapt and are quietly reassigned to shallow-band labour — the one job in the Directorate that resembles the debt-berth they despise. And Korrin's real fear is not the Commune or the Consortium. It's that the Choir is *asking for something*, and that the Directorate has spent 120 years preparing to give it.

---

## 🔷 Hadron Knights

**"Something is speaking. It is discourteous not to reply."**

### Identity

A magneto-kinetic techno-order founded in 118 PC by schismatic Consortium acoustics engineers and the disgraced Sull family. Small — perhaps 30,000 souls, the least populous power by an order of magnitude — and disproportionately powerful because they alone can work resonant crystal.

Entry is by acoustic aptitude testing at age nine. Those who pass enter a chapter-house and learn crystal-craft, resonance mathematics, and the liturgy of the Answering. Those who fail return home. The Knights are the only faction that cannot grow, and they know exactly how many years of relevance that leaves them.

### Governance

Nine **chapter-houses**, each a physical instrument built into a Resonance Field, coordinated by the **Choirmaster** — currently **Ivane Sull**, great-great-granddaughter of the surveyor who first recorded the Mouth's anomaly and was fired for it.

### The crisis

The **Second Chord**. The First Chord, completed 178 PC, transmitted into the Mouth and received a reply *forty-one seconds early*. Three technicians never regained speech. The Second Chord is designed to transmit something *structured* — an actual message.

It requires more resonant crystal than exists in Knight territory. It requires the Mouth's own rim deposits. And with the cycle at 39 hours and shortening, Sull has calculated a window: **build it now, or the thing at the bottom stops waiting.**

She has not told the other chapter-houses what she thinks happens then.

### Doctrine — *The Score*

Sound is their weapon, not their liability. Knight SIG is high but **directional** — emissions focus into cones, so they are deafening in front and quiet on the flank. Positioning determines who hears them.

The shape is a quartered circle, measured from the hull's own bow: **×1.00 inside the 90° cone, ×0.35 on either flank, ×0.10 in the wake** ([systems-echo.md](systems-echo.md) §8, which owns the numbers and the reasoning). Averaged over the compass that is 0.45, so a Knight is an ordinary hull with its loudness *moved* rather than a quiet one — and the ping, which is omnidirectional, is the one thing they own that ignores the doctrine entirely.

**Standing Wave** nodes create lines of sonic damage between paired emitters and raise local PropagationFactor to 2.0 — turning corridors into megaphones that harm everyone equally, including them.

- **Playstyle:** elite, expensive, few units, extremely high skill ceiling, dominant mid-game, fragile if outnumbered
- **Depth:** PR-2, instant refits paid in Resonance. **Sounding Spires** grant allied units +1 PR within 600 m — depth access as a support ability
- **Weakness:** cannot replace losses. Every Knight unit lost is a real, permanent strategic cost.

### Visual Identity

Symmetrical, blade-like, crystalline. Pale alloy and violet resonance crystal, with hard geometric facets that catch light no other faction produces: matte, on a hull and a structure alike, with a thin pale line ground along every edge. Units hum — visibly, with heat-shimmer distortion around active crystal. Silhouettes read as **instruments and blades**: precise bilateral symmetry, the only faction whose symmetry is exact — no growth, repair or accent ever breaks it.

**Palette:** `#8B5CF6` resonance violet · `#E6E9F2` alloy white · `#3B2E5A` shadow indigo · `#C9A6FF` crystal glow

### Superweapon — **Resonance Collapse**

Simultaneous detonation of a paired lattice: no damage, and inside a line you watched them draw,
twelve seconds in which nobody's hydrophones resolve a bearing. The Knights do not kill you. They
remove you from the conversation — briefly, and at a price they cannot pay twice without paying
for it in crystal.

- **Site:** a paired lattice — two Standing Wave nodes within 1,500 m with a corridor standing
  between them ([systems-echo.md](systems-echo.md) §8). Two structures, both named at Tier 3.
- **Charge:** **10 s** with both nodes ringing at **SIG 80**, down a corridor that carries at
  2.0 — the loudest fixed thing on the map. Everyone who has either node classified sees the
  footprint for the whole ten seconds.
- **Effect:** the corridor's own water — the line between the nodes, **600 m** either side of it
  and 600 m past each end, the radius the Spires already grant across — for **12 s**. Every
  hydrophone inside, friend and foe, is capped at **Tier 1**; a torpedo seeker inside loses its
  lock; without a bearing there is no torpedo to launch and no attack to order, and a gun still
  fires on what comes into its range. Not Tier 0: you know they are coming, and you do not know
  from where.
- **Price:** both nodes are destroyed, the corridor is gone, and — in the Fields, where the Order
  builds — the cells the corridor had un-scattered scatter again ([systems-echo.md](systems-echo.md)
  §3). The Collapse hands the water back to the crystal. A second Collapse is two more Spires,
  which is Resonance the thinnest economy in the game does not have to spare.
- **Counter-play:** the lattice is two buildings on a known map, the charge is ten seconds of
  the loudest thing the Order owns, and the footprint is a line. Stand off it, or come in from
  outside it when the nodes go — the Knights inside are as deaf as you are.

### What they'd never admit

The First Chord's three mute technicians are alive, in a chapter-house at 2,900 m, and they **write**. What they write is transcribed, sealed, and read only by the Choirmaster. Sull has never told anyone that the transcripts match the Directorate's dream records, word for word, across two hundred years and two organisations that have never shared data.

---

## Silhouette law

Each navy's *Visual Identity* above says what its hulls are made of. This section says how
a player tells them apart with the colour taken away, and it binds every hull. The chart is
drawn top-down, the colourblind palettes swap hue ([art-direction.md](art-direction.md)
"Reference palette"), and the recolour keeps a material's value but never its hue
([asset-prompts-3d.md](asset-prompts-3d.md) Block 2b). So what identifies a navy is the
outline of its plan.

**The test.** Draw the hull as a flat black plan at the chart's floor, the smallest size
the chart draws a hull: the 50 m Chorister at `FLOOR_PX`, 26 px, about half a pixel a
metre ([art-direction.md](art-direction.md), "Far-zoom readability scale"). Does it read
as its navy, and as its own kind within the navy? A part narrower than 4 m is under
2 px there.

Two of the Directorate's bands rest on such parts all the same. The measure reads limbs
and the forked reach off parts thinner than 3 % of the length, 2.4 m on an 80 m hull, so a
limb that counts is a thin one. The pilot, the Directorate Corvette
([#2026](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2026)), shows what the
floor keeps of them ([its floor test](screenshots/issue-2026/floor-test.png)). Its eight
limbs, 1.9 m thick at the root, draw as ticks one pixel wide and four long, and its fork
holds 5 px of open water. Its five waists, 12 to 30 % deep, are about a pixel a side on a
7 px beam and do not read there: they read on the baked map, at 4 px a metre. So at the
floor a Directorate hull is told by its fork and its limb rank. Whether a waist must read
there too is open
([#2051](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2051)).

On 2 December 2026 the roster mostly failed it. That day's measure covered the 62 hulls on
the roster sheet. The bake holds 12 more maps: the Directorate's Acolyte, Lure, Thurible
and Verger as the other three navies field them.

- For 31 of the 62 hulls, the most similar plan belonged to another navy's hull.
- The Commune and the Directorate drew the same lumpy oval. With fins and spikes stripped,
  their bodies showed the same spread of segment waists, mostly none.
- The Commune's Glider mirrored at about 0.53, and its Light Scout and Corvette at about
  0.77 and 0.83. Their paired fins sit at different stations on each flank, which reads
  as broken rather than grown. These are read about the best-fit centreline, since the
  maps do not carry the keel (see "The bands, and how each is read").
- Inside each navy, the Light Scout, Corvette and Cruiser differed mostly by size.

Each rule below states its argument about sound or depth, because a shape anchored to
neither is decoration.

### What every navy owes

1. **Symmetric in body, as nature builds.** Animals and machines are both bilaterally
   symmetric, and a plan that is not reads as broken rather than alien. So every hull
   mirrors about its keel at 0.85 or more. Asymmetry is an accent: one or two parts a
   player can point at, such as a lobster's larger crusher claw, a reed's alternate
   leaves or a crane bolted where the job needs it.
   - The Knights carry no accent and mirror at 0.97 or more. Exact symmetry is theirs
     alone, as precision is.
   - The Commune and the Directorate carry at least one accent. A small accent barely
     moves the mirror figure, so no band can demand one: the hull script's header names
     it instead.
   - The Consortium may carry one. Its patchwork shows in value.
2. **No hull borrows another navy's outline.** Drawn to one length, a hull's nearest plan
   is a hull of its own navy. That holds for every kind more than one navy fields: the
   Light Scout, Corvette, Cruiser, Abyssal Submersible, Harvester and Chorister, and the
   Acolyte, Lure, Thurible and Verger. Each navy composes the shared plan with its own
   rule below, so two navies' versions of one kind diverge rather than match.
3. **Each kind has its own outline in its navy.** Two kinds of one navy overlap by 0.85 or
   less. The Light Scout, Corvette and Cruiser of one navy overlap by 0.75 or less. Each
   of the three carries a plan feature the other two lack. The twelve features are recorded
   in [asset-prompts-3d.md](asset-prompts-3d.md) Block 3, one SIZE CLASS block a navy.
4. **Value separates parts, not hue.** Where a part must read apart from its neighbour, it
   steps in value. This is Block 2b's rule 2, restated here because each navy's value rule
   below depends on it.

### The Consortium: plate on a pressure hull, patched off-centre

*Endures sound, buys depth.* A Consortium hull is a submarine that has been repaired
rather than replaced:

- **The pressure hull is the hull.** A cylinder or a box carries everything. A sail, a
  plant, its stacks, a low citadel and the fixed masts a kind's brief names may stand on
  it. A flat weather deck as wide as the hull, with a house standing on it, reads as a
  surface ship and is never drawn. This rule is read in the round, from the conn camera,
  since a plan cannot show it.
- **The plan is built from straight runs and square or chamfered corners.** A curve
  appears only where a pressure vessel ends: a dished head or a bow cone.
- **Symmetric as a machine is, repaired in value.** The hull mirrors about its keel. A
  crane, sponson or drum stands off one side only where its job puts it there. Repairs
  show as patch plate in value, not as a bent outline.
- **The plan is full, but not a box.** The plan fills 0.65 to 0.90 of its bounding
  rectangle. Every hull's job breaks the body's outline: a crane arm, a tunnel or a drum
  stands at least 4 m clear of the pressure hull. The Spark is exempt from the 4 m by
  name. It is a 20 m craft that rides the Gantry's slip, so a part 4 m clear would be a
  fifth of its length, 2 px at the chart's floor, and one a side would make it wider than
  its berth. Its pressure cell lies in a lifting frame cut to that berth instead, and the
  fill band and every other rule here bind it.
- **In value:** at least two plate values show from above, a step apart, older plate
  darker than newer.

### The Commune: one smooth body, and what trails from it

*Avoids sound, terraforms depth.* A Commune hull is grown, and it runs:

- **One smooth body, or buds on a visible stem.** The body's outline has no shallow
  waist: a notch 10 to 35 % deep is a Directorate segment join. A hull built as buds on a
  stem, such as the Weaver or the Rootstock, pinches to its stem between every two buds,
  40 % deep or more. Where a Block 3 kind asks for segments, the Commune draws them as
  growth rings inside a smooth outline, in value, not in the outline.
- **A few large parts trail aft.** At most four fins, leaves or fronds are large, each at
  least 15 % of the length. Each tapers to a point or a round, sweeps its tip aft of its
  root, and leaves open water between itself and the body. The rule binds fins, leaves
  and fronds. A grown sheath or nose whose brief points it forward, as the Rootstock's
  does, is not one of them.
- **No bristled edge.** No rank of three or more small parts runs along a flank. A
  bristled edge is the Directorate's, so a rank is read on the outline: three or more
  small parts down one flank that stand on the hull's outline or clear of it, from above
  or from the conn view at its home pitch, 55° below the horizontal
  ([art-direction.md](art-direction.md) "Camera & Projection"). A part wholly inside the
  outline is in no rank, whatever line it makes in relief or in value. Under 55° small
  parts may stand clear of a hull's silhouette; that is not read. Where a shared kind's
  plan gives limbs, as the Chorister's folded walking limbs, the Commune grows them as one
  pair of fins. A kind whose plan already trails a pair of fins may count one of its pairs
  as that pair, as the Lure's inner fan pair stands for its walking limbs.
- **Symmetric as a fish is, accented by growth.** Paired fins sit at one station, one a
  side, and one of the pair is the larger. Leaves on a stem alternate a side at a time,
  as the Reed's do: the one large asymmetry nature makes freely. So a stem hull, the Reed
  or the Rootstock, is exempt from the mirror band by name.

### The Directorate: overlapping segments, reaching forward

*Listens best, born to depth.* A Directorate hull is a crustacean in formation:

- **Overlapping curved segments.** The body is a row of curved shell plates, each
  overlapping the next. Between every two plates is a shallow waist, 10 to 35 % deep: an
  overlap, never a stem. A plate is a shell, never a box. A hull over 50 m shows three
  waists or more, and a hull of 50 m or less shows two or more.
- **It reaches forward, forked.** Paired claws, antennae or planted limbs reach ahead of
  the head with open water between them on the centreline, for at least 10 % of the
  length. A rostrum may stand between them where the brief has one. A tapering nose is
  not a reach: a Commune hull trails and a Directorate hull reaches. The antennae are the
  Listening made visible. Planted limbs are the Acolyte's: its fore hydrophone pair
  stands ahead of the head, and the rank down each flank is counted without it.
- **It is many-limbed.** A hull over 50 m carries a rank of at least three limbs down each
  flank, each standing at least 4 m clear of the body. A brief that folds its limbs, as
  the Abyssal Submersible's manipulators are folded, is held to the rank at its folded
  pose: the elbows stand clear.
- **Symmetric in body, never in detail.** Plates and limbs pair across the keel, and
  their rhythm repeats down the hull. The details differ side to side: one claw is the
  crusher and the larger, as a lobster's is, and the photophores are unpaired.

### The Knights: blade and instrument, mirrored

*Weaponises sound directionally, projects depth.* A Knights hull is aimed:

- **Mirrored about the keel, exactly**, at 0.97 or more, with no accent. A hull that fires
  a beam down its axis is built about that axis.
- **Drawn in straight edges.** The outline is straight lines meeting at points. A round
  appears in plan only as a crystal ring.
- **Blade and instrument.** Every hull carries an instrument in plan beside its blade: a
  fork, a horn, a ring or a bar. A hull that is blade alone has dropped half its brief.
  The Thurible is the one exception, by name. Its instrument is its charge rack, the ring
  eight times over, and the rack lies on the shield's back, inside the outline, where up is
  the way the hull fires. So it reads from above in value and not in the flat plan, and
  every other rule here binds it.
- **In value:** pale alloy is the body and the lightest value in the plan. Shadow indigo
  and resonance crystal are accents on it, never the body under alloy edging. A hull's
  deck is body. The spine's ridge, a canopy, a well's floor and a seam across pale plate are
  accents.

### The bands, and how each is read

| Measure | Consortium | Commune | Directorate | Knights |
| --- | --- | --- | --- | --- |
| Mirror | ≥ 0.85 | ≥ 0.85; the Reed and Rootstock exempt | ≥ 0.85 | ≥ 0.97 |
| Accent, named in the script header | may | at least one | at least one | none |
| Fill | 0.65–0.90 | — | — | — |
| Body waists | — | none 10–35 % deep; a stem's 40 % or more | ≥ 3 over 50 m, else ≥ 2, each 10–35 % deep | — |
| Forked reach | — | — | ≥ 10 % of length | — |
| Limbs | — | — | ≥ 3 a side over 50 m, each ≥ 4 m clear | — |
| Nearest plan | own navy | own navy | own navy | own navy |
| Own navy, another kind | ≤ 0.85 | ≤ 0.85 | ≤ 0.85 | ≤ 0.85 |
| Own navy's three size classes | ≤ 0.75 | ≤ 0.75 | ≤ 0.75 | ≤ 0.75 |

Every measure reads the plan from the alpha of a hull's baked albedo map
(`packages/frontend/src/assets/hulls/maps/`), with one thing the map cannot give: the
keel. The bake centres each model on its bounding box
(`.claude/skills/hull-intake/scripts/page.html`), so a one-sided fin moves the map's
middle off the keel. The keel is the model's z = 0, where the hull script lays its
centreline, and the measure takes it from the model.

- **Mirror** is the plan's overlap with its own reflection across the keel.
- **Fill** is the plan's area over its bounding rectangle.
- **Overlap** compares two plans scaled to one length, keel on keel. It is the area they
  share over the area either covers, taken as the larger of the two orientations across
  the keel. **Nearest plan** is the hull of highest overlap.
- **Body waists** strips parts thinner than 3 % of the length and leaves out the fore and
  aft 15 % of it, the head and the tail stock. It then counts the notches in the body's
  full beam at least 10 % of the widest beam deep. A notch's depth is read as a share of
  the smaller bulge either side of it. The strip has a lower limit at the baked map's 4 px
  a metre: it strips nothing until its disc is a pixel in radius, 0.5 m across, which is
  3 % of 16⅔ m. On a shorter hull, the 16 m Treble and the 14 m Runner, nothing is stripped.
- **Forked reach** is the length of bow, ahead of the body's foremost bulge, over which
  the plan crosses its centreline as two separate runs with water between them, over the
  length.
- **Limbs** are read off the stripped parts along each flank, each limb's reach measured
  from the body's outline. A stripped part that touches the keel, such as a blade's
  point or a bar across a slot, belongs to neither flank. On a hull in lapped plates the shell
  is body out to its drawn corners, though a corner is as thin as a limb: so a corner is no
  limb, and a limb's reach is read from the corner beside it
  ([#2268](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2268)). A model mirrored to the millimetre
  still bakes a map whose outline differs from its reflection by a pixel, which can carry a
  part's reading across a threshold on one flank alone. So a plan whose differences from its reflection
  form a seam at most a pixel thick along its outline is read made even across the keel,
  and its two flanks read alike.
- **Accent** is a line of the hull script's header, its leading doc comment, that starts
  `Accent:` and names one part. A header with no such line names none.

On 2 December the Directorate's segment joins read 14 to 29 % deep and the Commune's stems
44 to 68 %, which is where the split at 35 and 40 % comes from. The bands are the 2
December figures turned into rules, corrected the same day after a builder's review
([#2042](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2042)). They hold as
written until the measure in
[#2025](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2025),
`tools/hull-models/plans.mjs`, records the roster against them. A band moves only by an
edit here, made from a pilot hull rather than from the remodels that follow it. This law
binds hulls. Structures are outside it until a measure reads them.

---

## Asymmetry Summary

| | Consortium | Commune | Directorate | Knights |
| --- | --- | --- | --- | --- |
| **Sound** | Loud, endures it | Quiet, avoids it | Listens best | Weaponises it, directionally |
| **Depth** | Buys access | Terraforms access | Born to it | Projects access |
| **Economy** | Industrial, richest | Organic, most efficient | Fauna-harvest, scaling | Crystal-gated, thinnest |
| **Army** | Few, heavy, tough | Many, fast, fragile | Very many, cheap, slow | Very few, elite, precise |
| **Wins by** | Attrition | Map control | Information + numbers | Positioning + burst |
| **Loses to** | Being outmanoeuvred | Being caught | Being denied the deep | Being outlasted |
| **Fears** | Insolvency | Being made to fight | Being wrong about the Choir | Extinction by arithmetic |

---

## Related

- **[characters.md](characters.md)** — the people running all this
- **[units.md](units.md)** — full rosters
- **[mercenaries.md](mercenaries.md)** — the moorages: crews who are not a power, who hire the three common hulls out under no flag, written in this document's shape
- **[systems-progression.md](systems-progression.md)** — what each navy's refit rate and rank story do to its doctrine
- **[art-direction.md](art-direction.md)** — silhouette and palette law
- **[campaign.md](campaign.md)** — how these crises collide
- **[world.md](world.md)** — the descent that produced all four, in a paragraph each
- **[world-map.md](world-map.md)** — the ground each holds: the plateaus, the west wall, the Fields, the trench country
- **[habitats.md](habitats.md)** — inside their cities: the Holding, the plateaus, the chapter-houses, Sufficiency
- **[timeline.md](timeline.md)** — 19, 33, 52 and 118 PC, and the four crises dated
- **[culture.md](culture.md)** — the register each doctrine is argued in
- **[glossary.md](glossary.md)** — the Klaxon, the Veil, the Listening and the Score, defined as a set
