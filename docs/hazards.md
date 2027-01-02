# Echoes of the Abyss — Environmental Hazards

Dynamic, readable, faction-flavored threats that shape strategy.

## 1. Geothermal Vent Eruptions

### Visual Cues

- Pulsing red/orange glow beneath the seabed
- Steam plumes rising in intervals
- Magma particles drifting upward
- Rock cracks widening before eruption

### Gameplay Mechanics

- Periodic eruptions dealing high AoE damage
- Units pushed away by pressure shockwave
- Buildings take reduced damage (but still vulnerable)
- Can be used as natural defenses
- A hull over a waking vent is told: once in the log, and by ear for as long as it stays ([audio-direction.md](audio-direction.md) §4, "An eruption")

### Faction Interactions

- Bathyarch can stabilize vents for energy boosts
- Pelagia suffers extra damage (organic hulls)
- Abyssal units resist knockback
- Hadron can predict eruptions via resonance sensors

### What the telegraph tells whom

The telegraph is public, so no countdown on it moves with a hull. Two of the lines above move a vent's clock, and a public clock that moved with them would tell every player a hull was there that nobody had heard (#1303).

- **A dormant vent shows no countdown.** Stabilising lengthens its dormancy, so its clock is a Consortium presence in disguise. Every player sees the site and its phase; nobody sees how long it will sleep.
- **The warning is the nominal 25 s, for everyone.** A Hadron listener no longer lengthens it.
- **Hadron's prediction is Hadron's own.** A Hadron hull or structure within three radii of a vent sees that vent turn to warning 6 s before it does for anyone else, its ring closing over 31 s rather than 25 s. The foresight is in its telegraph alone: the vent erupts on the same tick for every player.
- **A vent within 6 s of stirring cannot be held back.** Stabilising accrues only while more than that is left of the dormancy, so a Consortium hull arriving late cannot move a vent a Hadron listener has already called.

What this keeps, on purpose (#1396). Two public telegraphs still move with a hull, and both stay:

- **A held vent stirs late.** The dormancy is 55 s by nature and its start is public, so a vent still asleep past that tells a player keeping time that a Consortium hull is holding it. The tell is slow and coarse: it arrives no sooner than 55 s into the dormancy (49 s for a Hadron listener, whose ring expects warning 6 s early), never says which hull or when it came, and a hold buys at most 30 s. It is also no secret worth hiding: the vent is a public site, and holding one means standing a hull on it. Hiding the start of dormancy would cost every player the plume's end, and a seeded spread of dormancies is a mechanic change, not a telegraph fix.
- **Kelp's public phase turns under a cutter and a blast** (§4). A canopy opens after 6 s of a Bathyarch hull running its cutters, which add 40 SIG to that hull; a blast opens one for 12 s; and a bed cut bare stays open until it regrows (§4). Cutting and blasting are not quiet, so the turned phase tells a distant player what a near one hears. What it tells is where the canopy is open, which is the counter-play §4 builds the field around.

## 2. Toxic Brine Clouds

### Visual Cues

- Greenish fog drifting slowly
- Floating chemical particles
- Dead fish and damaged flora
- Corroded metal debris

### Gameplay Mechanics

- Continuous DoT (damage over time)
- Reduced visibility
- Slower movement
- Projectiles passing through suffer accuracy penalties

### Faction Interactions

- Pelagia can cleanse brine with algae reactors
- Abyssal bio-units are immune
- Hadron sonic pulses disperse clouds
- Bathyarch can harvest brine for chemical weapons

## 3. Abyssal Pressure Zones

### Visual Cues

- Pitch-black void
- Heavy volumetric fog
- Distorted sonar readings
- Crushed wrecks scattered around

### Gameplay Mechanics

- Units take pressure damage over time
- Sensors fail → reduced detection range
- Projectiles slow down
- Some units cannot enter at all

### Faction Interactions

- Abyssal Directorate thrives here (no penalties)
- Hadron suffers reduced resonance efficiency
- Pelagia units lose bioluminescent stealth
- Bathyarch heavy subs take extra pressure damage

## 4. Kelp Entanglement Fields

### Visual Cues

- Dense kelp strands
- Bioluminescent spores drifting
- Schools of fish weaving through
- Soft green fog

### Gameplay Mechanics

- Movement speed reduced
- Stealth units gain bonus concealment
- Large units risk temporary immobilization
- Explosions clear kelp temporarily

### Faction Interactions

- Pelagia moves freely
- Abyssal bio-units tear through kelp
- Hadron units get stuck more easily (sharp fins)
- Bathyarch can burn kelp with thermal cutters

### How a kelp field works

Kelp is the first **permanent** hazard. An eruption fires and subsides, a current runs and slackens, but kelp is simply there — it has no cycle to be dormant in, so a field is always gripping unless something is actively holding it back. It sits in the Active phase for the whole match and drops to Dormant only while suppressed, which is what that phase has always meant: visible as a site, doing nothing.

**It is drag, not a trap.** A hull inside the field moves at a fraction of its speed and keeps moving. Large hulls hit a harder floor than small ones — a Cruiser shoulders through kelp far worse than a Light Scout slips past it — but nothing is ever brought to a halt.

*Temporary immobilisation is deliberately not modelled.* The clause above asks for it, and the honest way to build it is a roll per second against hull size, which is the one thing this design keeps refusing elsewhere: the equivalent guard-rail in [bestiary.md](bestiary.md) §8 answers "fauna aggro feels random" with "every threshold is deterministic against perceived loudness", and [CLAUDE.md](../CLAUDE.md) fixes the target emotion as dread rather than confusion. A Cruiser that crosses the same kelp twice and is seized only the second time has learned nothing. The speed floor delivers what the clause is *for* — big things do badly in kelp — without dice. If immobilisation returns, it should be a deterministic accumulation a player can see coming, not a coin.

**Moving through kelp is loud.** This is the trade the biome exists to create, and the reason the field is a decision rather than mud. Kelp already masks: it is PropagationFactor 0.55, the quietest ground on the map bar the Thermal Veins ([environments.md](environments.md)). But *pushing* through it — thrashing a hull against a few hundred metres of holdfast — is work, and work is noise. SIG is added in proportion to how hard the field is dragging on that particular hull, so:

- a hull sitting still in kelp is silent, and hidden;
- a hull creeping through pays a little;
- a Cruiser driving flat out through the maze core is the loudest thing in the quietest biome on the map.

The quiet route is the slow route. Take it fast and it stops being the quiet route.

**Something can clear it, briefly.** A field stops gripping when it is cut or burned, and comes back when whatever did that stops. Two things suppress a field:

- **A blast inside it.** Any detonation with a radius — a mine, a depth charge ([systems-combat.md](systems-combat.md) §6) — tears a hole in the canopy that takes time to close.
- **A Bathyarch hull standing in it**, running thermal cutters. This is not instant: the canopy takes seconds of continuous presence to come apart, holds open while they stay, and closes just as slowly once they go. Burning a path is therefore a commitment to *stand there*, the same bargain §1 strikes with vent stabilisation — and it is **loud**, because thermal cutters are industrial machinery running in the one biome built for hiding. Clearing the maze core announces that you are clearing the maze core.

**A hull, and its cutters running** — both halves of that sentence are conditions, and a canopy opens only for a hull that meets them. A structure is not a cutter, so a bio-reactor standing in the bed it renders does not also burn it; and **Silent Running turns the cutters off**, which is the clause [systems-echo.md](systems-echo.md) §6 applies to every worked act in this game — mining, sowing, a bloom-share tend — and a cut drive turns them off too, since #1237. Silence and a thermal cutter are the same decision asked twice: a Consortium hull on silent watch in kelp takes no crop, holds no canopy open, and pays none of the noise of cutting. Silence, or the drive cut below it, is also the only way a Consortium hull is ever quiet in kelp, which is what makes "a hull sitting still in kelp is silent, and hidden" a promise to every navy rather than three.

Cutting is also the whole of the Consortium's answer to kelp: they are dragged like anyone else while the canopy holds, because their doctrine is to destroy the obstacle rather than to swim better through it. Note that this means **every faction has an opinion about kelp** — there is no neutral case and no default multiplier to fall back on.

**The canopy is also a crop, and that makes the field an economy as well as a hazard.** A bed carries standing crop; the crop *is* the canopy, so what a field masks and what it grips both fall as it is harvested, and a bare bed is not a hazard at all. Cutting one is therefore two things at once — a path opened and a payment taken — and the field's drag, its +30 SIG and its PF are all read off the same number. [systems-flora.md](systems-flora.md) is that system; this section stays the authority on how a field behaves at full canopy.

A suppressed field is drawn but inert: no drag, no noise, nothing to route around. Its kelp lies down for as long as it is open, and stands again when it grips, so a player sees from across the water which canopy is open and never how much of a standing one is left: the phase is public and the crop is not (§1). That is the counter-play, and it is loud in its own right — you either fire ordnance or park a hull where everyone can hear its cutters.

*Bonus concealment for stealth units is not modelled either.* Kelp is already the masking biome, and stacking a second propagation multiplier on the one ground that already hides you risks turning the maze core into a hole in the map rather than cover. "Stealth units" also names no category the simulation has — Silent Running is a state any hull can enter, not a class of hull. If this clause returns it should say which of those two it means.

## 5. Resonance Storms

### Visual Cues

- Violet lightning arcs through water
- Sonic ripple distortions
- Crystals vibrating violently
- Magnetic debris floating erratically

How each is drawn, and the bank of silt along the edge: [art-direction.md](art-direction.md#a-storm), "A storm" (#2643).

### Gameplay Mechanics

- Random sonic shockwaves damaging units
- Magnetic interference → disables abilities
- Buildings take reduced damage
- Projectiles curve unpredictably
- A hull in a gathering storm is told: in the log as it gathers and as it sets in, and by ear for as long as it stays ([audio-direction.md](audio-direction.md) §4, "A storm")

### Faction Interactions

- Hadron Knights gain temporary buffs
- Pelagia organic tech becomes unstable
- Bathyarch machinery malfunctions
- Abyssal creatures panic (reduced control)

## 6. Abyssal Creature Migration

### Visual Cues

- Massive silhouettes moving in the fog
- Bioluminescent eyes
- Disturbed sediment clouds
- Deep rumbling sounds

### Gameplay Mechanics

- Creatures move across the map on fixed paths
- Collision causes heavy damage
- Can destroy buildings
- Can be lured with bait structures
- Fauna are drawn to noise — high-SIG activity near creature territory increases migration and aggro risk (see [systems-echo.md](systems-echo.md))

### Faction Interactions

- Abyssal Directorate can temporarily control creatures, and harvests fauna for Biomass — they are structurally rewarded for letting enemies be loud near their ecosystem
- Pelagia can pacify them
- Hadron can repel them with sonic pulses
- Bathyarch can harvest remains for rare resources

## 7. Chemical Spill Zones

### Visual Cues

- Bright neon slicks
- Corroded metal fragments
- Bubbling water surface
- Toxic foam patches

### Gameplay Mechanics

- Severe DoT
- Armor degradation
- Reduced healing/repair
- Explosive chain reactions if ignited

### Faction Interactions

- Bathyarch can weaponize spills
- Pelagia can neutralize them
- Abyssal bio-units mutate (temporary buffs)
- Hadron suffers heavy penalties

## 8. Cold Shock Currents

### Visual Cues

- Blue/white streaks
- Fast-moving water particles
- Frost forming on metal surfaces
- Cracked ice crystals drifting

### Gameplay Mechanics

- Sudden movement speed reduction
- Energy weapons lose effectiveness
- Hull integrity drops temporarily
- Can push units off course

### Faction Interactions

- Hadron unaffected (mag-propulsion)
- Pelagia slows dramatically
- Bathyarch reactors stall
- Abyssal creatures freeze briefly

### How a current works

A current is the first **sustained** force in the game. An eruption is a shove — four seconds, radial, and over. A current runs for its whole active phase and pushes one way the entire time, which makes it the first hazard a player routes *around* rather than only flees.

**It flows one way, and the map says which way.** A current site carries an authored bearing, published to every client like the rest of a hazard state, and it does not change during a match. A player learns "the cold runs north-west to south-east through the labyrinth" the way they learn where the vents are. The alternative — a direction derived from the site, or one that rotates — would make the map arbitrary rather than dangerous, and [CLAUDE.md](../CLAUDE.md) fixes the target emotion as dread rather than confusion.

Three consequences follow, and together they are the mechanic:

- **Riding it is free, and fast.** A hull travelling with the flow is carried, and arrives sooner than its speed alone would allow.
- **Crossing it costs you your line.** Drift is a displacement, not a change of heading: a hull under orders keeps steering at its target and crabs sideways, so it still arrives — by a longer, bowed path than the one its player drew.
- **Fighting it costs noise.** See below. This is the half that makes a current a decision rather than a toll.

**Holding station against a current is loud.** A hull driving into moving water is loading its engines against it, and in this game work is noise. SIG is added in proportion to how directly a hull opposes the flow: none at all when it rides with the current, most when it drives straight into it, and the whole range in between. Drifting is silent — a hull under no orders is *carried*, and being carried is not work.

So the current is not a movement tax. It is a choice between the long way round with the water and the short way through it, and the short way announces itself. That is the same bargain [systems-depth.md](systems-depth.md) §5 strikes with depth — fast in, slow out — turned on its side.

This does **not** break Silent Running. It is a load, not an event: SIG is added for as long as a hull fights and stops the moment it stops, the same shape as a Resonance Storm's SIG penalty on Pelagia hulls (§5). A silent hull can cross a current; it will simply not be as quiet as it thinks while it does.

**A current does no damage.** Two of the Gameplay Mechanics bullets above are deliberately not modelled rather than approximated:

- *Energy weapons lose effectiveness* needs a weapon taxonomy the roster does not have — nothing distinguishes an energy weapon from any other. It belongs with the combat design ([systems-combat.md](systems-combat.md)).
- *Hull integrity drops temporarily* would be the only temporary maximum-HP effect in the game. What "temporarily" means — and what happens to a hull already below the reduced maximum — has to be specified before it is built.

**Faction interactions**, of which three are modelled:

- **Hadron are unaffected.** No drift, no slowing, no noise. Mag-propulsion does not care what the water is doing, and this is the one hazard a faction simply ignores.
- **Pelagia slow dramatically.** A much harsher speed multiplier than everyone else's, so the faction that already trades speed for quiet pays twice here.
- **Abyssal creatures freeze briefly.** Fauna caught in an active current stop moving until it subsides. They still hear, and they still bite what is beside them — a frozen predator is not a safe one.
- **Bathyarch reactors stall** is *not* modelled, and the reason is worth writing down rather than deferring silently. "Reactors" points at Thermal Draw rather than at propulsion — a stall should cost capacity, not speed, or it is only Pelagia's interaction again. But the structures that carry draw capacity are the Bastion and the Vent Tap, a Vent Tap must stand on a thermal vein, and no vein on the Kelp Labyrinth is within 1,300 m of a current site. The reading is unreachable on the only map that has currents, so it needs a map change or a different spec first, and inventing a propulsion stall to fill the row would be the doc describing something it does not mean.

## Hazard Integration Rules (RTS-specific)

### Readability

- Every hazard must have clear telegraphing
- Color coding by what a hazard does to a hull: a simulated hazard's ring, its countdown and any fill are threat red if it takes hull, and cyan if it does not
- Distinct particle FX
- Predictable timing (except storms)
- No public countdown moves with a hull (§1, "What the telegraph tells whom")

**An eruption and a storm are red, a current and a kelp field are cyan**, in every phase. It is the interface's own rule, *red warns you, cyan tells you* ([style-neon-noir.md](style-neon-noir.md), "The neons"). A storm was cyan until #2489, and a whole one takes 408 hull where a harvester has 300. The two reds share a rim and the ring that closes on it, and the answer to both is to leave. An eruption's ring is filled while it fires, and a storm's is not: the storm itself is in the water inside it (#2643, [art-direction.md](art-direction.md#a-storm)). The log names which it is as well, once a hull of the player's is in the ring. A site with no behaviour yet is a faint red too.

### Balance

- Hazards should shape strategy, not dominate it
- Factions should have unique interactions
- Hazards should create map control opportunities

### Art Direction

- Use fog layers for depth
- Strong rim lighting for readability
- Bioluminescence for natural illumination
- Particle FX for danger telegraphing

---

## Implementation Status

Four of the eight are simulated. The framework is the deliverable; the remaining four are additions to it rather than new systems.

| Hazard | Status |
| --- | --- |
| 1. Geothermal Vent Eruptions | **Implemented** — full cycle, damage, knockback, acoustic spike, all four faction interactions |
| 2. Toxic Brine Clouds | Site only — placed and telegraphed, no behaviour |
| 3. Abyssal Pressure Zones | Site only. Crush attrition already exists as a depth mechanic ([systems-depth.md](systems-depth.md)); a *zone* would layer on top of it |
| 4. Kelp Entanglement Fields | **Implemented** — permanent drag with a large-hull floor, the acoustic cost of pushing through, blast and thermal-cutter suppression, all four faction interactions. Immobilisation and stealth concealment deliberately not modelled — see §4 |
| 5. Resonance Storms | **Implemented** — full cycle, PF degradation, light damage, three of four faction interactions |
| 6. Abyssal Creature Migration | Partly — "collision causes heavy damage" and "can destroy buildings" ship as Sounder transit ([bestiary.md](bestiary.md) §4). Fixed corridors, bait structures and the four faction interactions are still unwritten |
| 7. Chemical Spill Zones | Site only |
| 8. Cold Shock Currents | **Implemented** — full cycle, directional drift, speed penalty, the acoustic cost of fighting it, three of four faction interactions |

A **site** is a position and a radius authored into a map ([maps.md](maps.md)); a **simulated** hazard additionally has a phase, timers and effects. Sites are drawn either way, because hazard telegraphing is a core map principle and a site the player cannot see is a trap rather than a hazard.

### The lifecycle

Every hazard runs **dormant → warning → active → decay → dormant**.

The warning phase is a design constraint, not polish. [CLAUDE.md](../CLAUDE.md) fixes the target emotion as *dread, not confusion*, and an unannounced instant kill teaches a player that the map is arbitrary rather than that it is dangerous. The warning is sized against the **slowest hull in the roster clearing the largest authored plume** — a Bulwark at 30 m/s ([units.md](units.md), the slowest hull in the roster since #461) needs 23.3 s to cross 700 m from the centre, so the window is 25 s; it was 20 s while the Harvester's 40 m/s was the floor. There is a test that keeps that true when either number moves.

Dormant sites stay drawn, faintly. A hazard the player can forget is a hazard that will surprise them, and surprise is the failure mode the warning exists to prevent.

### Two shapes of hazard

The implemented pair was chosen to exercise opposite ends of the framework:

**Eruptions damage hulls and give them away.** A hull caught in the plume takes damage, is thrown outward, *and* is spiked to SIG 55 through the ordinary acoustic path — so being hurt and being found are the same moment. That is this game's thesis applied to weather, and it is why an eruption is an acoustic event rather than a damage zone.

**Storms attack information.** A storm multiplies PropagationFactor inside its area, which reaches detection as a write to the per-cell array the Echo Layer already reads on every path integral. No new code path, and biome and storm compose for free. Modifiers are **recomputed from the biome rather than inverted**, so overlapping storms are exact and a long match cannot drift. They take hull as well, 12 a second while one stands, so the price is the time spent inside: a harvester that sails straight across the middle of a 900 m storm is lost on the way, and a corvette pays about 254 of its 420.

### Faction interactions

These are why hazards are asymmetric content rather than weather. §1 and §5 are implemented in full, with one exception:

- §5's *"Abyssal creatures panic (reduced control)"* is about **fauna**, which now exist ([bestiary.md](bestiary.md)) but have no player-controlled variety for a storm to disrupt. It remains unimplemented rather than approximated: what the doc describes is the Directorate losing control of animals they command, and nothing commands animals yet.

§1's *"Bathyarch can stabilize vents for energy boosts"* pays in **Thermal Draw capacity** ([economy.md](economy.md) §2) — *energy* is what the doc says, and draw is the power resource. The first implementation paid a nodule trickle only because Thermal Draw did not exist yet.

Related: [maps.md](maps.md) · [environments.md](environments.md) · [systems-echo.md](systems-echo.md)
