# Echoes of the Abyss — RTS Map Layout Concepts

Readable, tactical, atmospheric — built for the underwater world.

## Core Map Design Principles

- Clear silhouettes — terrain must be readable even in dark biomes
- Biome contrast — each region has distinct color + shape language
- Hazard telegraphing — players must see danger before entering
- Multiple attack routes — no single dominant path
- Factions interact differently with terrain and hazards
- **Verticality through depth.** Every region carries a seabed depth, and may carry a roof.
  Trenches are deep floors, plateaus are shallow ones, and caverns and tunnels are regions
  with a ceiling — water under rock, reachable only from below. A route over a ridge and a
  route under it are different routes with different costs, and only one of them can be
  seen from above. See [systems-depth.md](systems-depth.md) §1.

A map a player can pick also carries an **On the setup card** line: what a newcomer reads on
the setup screen ([ui-ux.md](ui-ux.md) §14), in plain words, where *Ideal Use* keeps the
designer's shorthand ([#1587](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1587)).
The three in the public catalogue carry one; an archetype gains one when it is built.

## Map Type 1 — The Ventfront Divide

A geothermal battlefield split by erupting thermal veins.

### Layout Logic

- Central geothermal vent line divides the map
- Two safe plateaus on each side for base building
- Multiple narrow crossing points
- Side tunnels for flanking
- **Two bloom gardens**, one in each transit gap between the base plateaus and the vent
  line — shallow kelp shelves in water that is otherwise deep and open
- **A kelp bed behind each base**, in the back corner of its plateau — the map's only ground
  that is Kelp Forest and deep enough to seat a structure, and so the only place on it a
  bio-reactor can stand
- **Drawn as places, not boxes** (#1106): the vent line swells about its two vents and
  narrows where the plateaus press in, each plateau turns a flank to the middle, the trench
  lips break at the corners and recede across the gaps, and the coral reefs reach out of the
  vents at either end. The shapes moved outlines, not the water between seats: every
  straight line from one spawn to another crosses the cells it always did, and the trenches
  stay off all of them, because the loud way is the way round. Their edges are drawn
  worn, and no cell moves (#2449, [map-visuals.md](map-visuals.md) §4)

### Biome Distribution

- Center: Thermal Veins (hot, bright, dangerous)
- North/South: Abyssal Trenches
- East/West: Kelp Forest Plateaus
- Mid-north and mid-south: shallow Kelp Forest shelves, the bloom gardens

### Hazards

- Geothermal eruptions (predictable intervals)
- Toxic brine pockets near mining rigs
- Kelp entanglement fields, one behind each base, off the harvester's run to its home field

### Strategic Dynamics

- Bathyarch gains early control via vent stabilization
- Pelagia uses kelp forests for stealth flanks, and earns on the gardens — which are the one
  thing on this map two seats can reach at the same distance
- Abyssal thrives in trench side routes
- Hadron dominates crystal-rich corners
- A navy that renders its own bed buys hulls with the quiet of its own apron: the reactor
  holds SIG 50 while it works and eats the canopy nearest it first, so a base that funds
  itself this way is heard from further out every minute it does

### Ideal Use

Competitive 1v1 or 2v2; high-pressure mid-control gameplay.

### On the setup card

Four seats on two plateaus, with a line of erupting vents between them whose roar hides a hull. A few narrow crossings, and tunnels round the sides.

## Map Type 2 — Kelp Labyrinth

A dense maze of kelp forests with hidden paths and stealth zones.

### Layout Logic

- Central kelp maze with multiple winding routes
- **Walls with height** (#2368): the outer wall tops out at 450 m and the inner one at 700 m,
  over corridors 1,800 m deep, so each closes different water and the way through is a
  question of depth as well as of bearing
- **An arch at each corner pocket** (#2368): the outer wall is carried over the pocket's inner
  corner on a 520 m roof, so the pocket is a door at the depth a hull works at
- **A terrace under each seat**, 700 m deep, carrying the Bastion, the Foundry and the home
  field
- Open outer ring for expansions
- Hidden tunnels connecting corners
- **Hulls pass over and under each other** (#2370): the one shipped map where a hull holds
  clear of another in depth as well as in plan, and passes under a building that hangs over
  a corridor
- **Four-fold symmetric by construction.** The maze is authored as one quadrant and the
  other three are its mirror images, so every seat faces the same labyrinth
- **Drawn as places, not boxes** (#1137): the open ring is a lagoon whose coral rim bows in
  between the seats, shouldering the vent fields north and south and reaching a cell from the
  outer gates east and west, and each corner pocket spreads out of the maze into the lagoon
  as a pit. The shapes moved no cell on a line between two seats, so each neighbour still
  looks down the coral ring and each opposite corner across the same water. The maze and
  its central pocket stay boxes: the corridors are the map, and the pocket's corners stand
  on both diagonals. Their edges are drawn worn, and no cell moves (#2417,
  [map-visuals.md](map-visuals.md) §4)

### Biome Distribution

- Center: Kelp Forest Plateaus
- Outer ring: Coral Ruins
- Deep pockets: Abyssal pressure zones

### Hazards

- Kelp entanglement fields
- Cold shock currents in deeper pockets

### Strategic Dynamics

- Pelagia dominates central stealth routes
- Abyssal uses pressure pockets for ambushes
- Bathyarch must clear kelp to create firing lanes
- Hadron uses resonance towers to reveal hidden paths

### Ideal Use

Four-seat skirmish; stealth-heavy, broken-sightline gameplay.

It read *asymmetric campaign missions* until #626, and the map was authored to that reading: the corner pressure pockets, both bio-reactor beds and both outer cold-shock sites sat on the NW-SE diagonal alone, so two of its four seats reached everything measurably later and approached the crystal through different water. An archetype is a member of the public catalogue by definition — a mission map is authored per mission, resolved by mission id, and cannot be selected in a skirmish at all — so this one had to be one thing or the other. It is a four-seat skirmish map, and its content now says so on both diagonals.

The maze was the half #626 left, and it is settled the same way: **a mirrored maze is still a maze.** Nothing in a labyrinth's character requires that four players get four different labyrinths, and the argument that the corridors *are* the map is an argument about how carefully a maze must be authored rather than an argument for authoring it asymmetrically. So the maze is written as one quadrant and mirrored into the other three, which puts the symmetry in *how the data is written* rather than in its numbers: the next edit cannot reintroduce the drift without deleting the mechanism that generates the other three quadrants. Ventfront Divide and the Abyssal Rift Corridor are both held to cell-perfect symmetry, and this archetype now is too.

What the quadrant says is two concentric kelp walls around the central pocket, each with one gate per side and the gates **staggered** — the outer wall opens on the centre lines, the inner wall on the diagonals. A run at the crystal is therefore never a straight one: through the outer gate the inner wall is broadside, and its door is a quarter turn away along a 250 m corridor. The four corner pressure pockets are the other four doors, painted over the outer wall's corners, so the shortcut through the maze is the fast way in and still the one that costs hull.

**The walls are ground, not only kelp.** Until #2368 they were not: 93% of this map had one floor, 1,800 m, so its walls changed what a hull sounded like and never where it could go, and a hull at any depth crossed both in a straight line. Now each wall closes a different stretch of water:

- **The outer wall, 450 m.** It stands over the 600 m a hull works at. At working depth a hull goes round, by a gate or a corner pocket: sailed, the water just behind the wall's middle is twice as far as it looks. Over its top is the straight way, for a hull ordered up to it: 50 m of Mid-Water, then the Shelf, where a Lampfry shoal scatters ([bestiary.md](bestiary.md) §4) and a Directorate hull takes damage ([systems-depth.md](systems-depth.md) §3).
- **The inner wall, 700 m.** A hull at 600 m crosses it. One that has dived for the duct or for a pocket meets a cliff, and goes round by the doors on the diagonals. It rises no higher because the two bio-reactor beds lie on it, and but for the few kelp cells under the arches it is the only ground on this map a bio-reactor can stand on.
- **An arch over each pocket's inner corner.** The wall shut the pockets when it rose: a pocket met the corridor at one point, and the cells on both sides of that point were wall. So the wall is carried over the corner, 500 m of stone on a 520 m roof. A hull at 600 m passes under it, and the straight run from a seat to the crystal is as long as it ever was. It still goes through a pocket, PF 1.6, the loudest water on the map.
- **Beside the walls**, the two side tunnels run at 700 to 1,800 m, as they did.
- **At their foot, coral.** Colonies of living coral stand along both walls and light the faces from below, one cell in two wherever a face comes down to a corridor, and none over the deep pockets ([art-direction.md](art-direction.md#environmental-shapes)). It is dressing: it blocks, slows and hides nothing.

So the maze has a way round by its gates, a way under by its arches and a way over, and none of them is free. A plain order to a hull at its 600 m takes the first two, whichever is shorter; over is a depth order. A hull sent home along the floor climbs its own terrace at the end, over a pocket's 2,600 m or not ([#2382](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2382)). One corridor has room for two lines of Corvettes, one 400 m over the other, and they pass without touching ([systems-depth.md](systems-depth.md) §2, #2370). Nothing about its sound moved: not one cell changed biome, so every PropagationFactor on the map is what it was, and so is every line between two seats.

**The seats came down to ground with it.** Every other map's bases stand within 100 m of the seabed, and these four hung 1,200 m over it, with a loiter position under each. The terrace ends short of the wall tunnel's mouth, since a road under a 700 m roof needs deep water to dive from.

### On the setup card

Four seats round a kelp maze, where a hull is hard to hear. Go round its walls, over them or under them, to the crystal at its centre. Hulls can pass over and under each other here.

## Map Type 3 — Abyssal Rift Corridor

A long trench map with brutal choke points and vertical depth gameplay.

### Layout Logic

- Central trench corridor (long, narrow, deep)
- Side plateaus for expansions
- Vertical depth layers with fog separation
- **Drawn as places, not boxes** (#1138): the rift is a canyon rather than a bar. It leaves
  each apron narrow, leans its west reach toward the north vents and its east reach toward
  the south ones, closes to a throat at each choke and opens into a basin about the crystal.
  The vents are round fields on its lip, each reef lies along the rim as a bank that reaches
  down where a reach leans away from it, the aprons round their shoulders and the corner
  fields spread from the corners as quarter rounds. The shapes moved no cell on the line
  between the two seats, which runs down the trench by design, and the chokes kept theirs:
  they are the brutal choke points, and the rift now narrows into each

### Biome Distribution

- Center: Abyssal Trenches
- Side: Thermal Veins + Coral Ruins
- Corners: Resonance Fields

### Hazards

- Pressure zones (constant DoT)
- Abyssal creature migration paths
- Sonic resonance storms in corners

### Strategic Dynamics

- Abyssal Directorate has home-field advantage
- Bathyarch must build heavy armor to survive pressure
- Pelagia struggles in trench but excels on side plateaus
- Hadron controls corner resonance fields for tech boosts

### Ideal Use

1v1 competitive; high-skill micro + positioning.

### On the setup card

Two seats, one at each end of a long, deep trench. Narrow choke points, and pressure that wears down a hull in the deepest water.

## Map Type 4 — Crystal Convergence

A symmetrical map centered around a massive resonance crystal formation.

### Layout Logic

- Central crystal cluster (high-value tech zone)
- Four radial lanes leading to bases
- Outer ring with resource nodes
- Diagonal tunnels for flanking

### Biome Distribution

- Center: Resonance Fields
- Mid-ring: Coral Ruins
- Outer ring: Kelp + Thermal mix

### Hazards

- Resonance storms (random pulses)
- Magnetic debris fields
- Toxic brine pockets near ruins

### Strategic Dynamics

- Hadron gains major buffs in center
- Bathyarch can mine crystal fragments
- Pelagia uses coral ruins for ambushes
- Abyssal thrives in dark diagonal tunnels

### Ideal Use

2v2 team battles; strong mid-control + tech race.

## Map Type 5 — Sunken Metropolis

A ruined underwater city with tight corridors and vertical combat layers.

### Layout Logic

- Multi-layered ruins with ramps and collapsed domes
- Central plaza with open combat space
- Underground tunnels beneath main lanes
- Side districts for expansions

### Biome Distribution

- Center: Coral Ruins
- Lower levels: Abyssal pockets
- Upper levels: Kelp overgrowth

### Hazards

- Chemical spill zones
- Collapsing structures (timed hazards)
- Cold shock currents in lower tunnels

### Strategic Dynamics

- Bathyarch excels in tight industrial corridors
- Pelagia uses upper kelp layers for stealth
- Abyssal dominates lower tunnels
- Hadron controls vertical chokepoints with sonic pulses

### Ideal Use

Campaign missions; narrative-heavy battles.

## Map Type 6 — The Fourfold Frontier

A macro-focused map with four distinct biome quadrants.

### Layout Logic

- Each quadrant is a different biome
- Central neutral zone with rare resources
- Multiple wide lanes for large armies
- Balanced symmetry for competitive play

### Biome Distribution

- NW: Thermal Veins
- NE: Kelp Forest
- SW: Abyssal Trench
- SE: Resonance Field
- Center: Coral Ruins

### Hazards

- One signature hazard per quadrant
- Center has mild hazards but high rewards

### Strategic Dynamics

- Each faction has a "home biome" advantage
- Encourages multi-front macro play
- Strong scouting required

### Ideal Use

1v1, 2v2, 4-player FFA; balanced competitive map.

---

## Scaffold Status

Three archetypes are implemented, in `packages/backend/src/sim/maps/`. They were chosen to span the PropagationFactor range rather than for variety — PF is the game's main lever, and the point of having more than one map is having more than one PF landscape to test a faction on:

| Archetype | Implemented | The argument it makes |
| --- | --- | --- |
| Map Type 1 — The Ventfront Divide | Yes (default) | A **masked middle** at PF 0.45 with loud flanks: the contested ground is the quiet ground, and the fast routes are the loud ones |
| Map Type 2 — Kelp Labyrinth | Yes | **Broken sightlines** — kelp does not hide an army so much as destroy your sense of how far away one is |
| Map Type 3 — Abyssal Rift Corridor | Yes | A PF 1.6 highway with **no secrets** down its length |
| Map Type 4 — Crystal Convergence | Not yet | |
| Map Type 5 — Sunken Metropolis | Not yet | Sorrowgate is cut from this shape, but a one-seat chamber is not the four-seat archetype |
| Map Type 6 — The Fourfold Frontier | Not yet | |

Which of these a rated duel draws, and how it seats two commanders on a four-spawn map, is [competitive.md](competitive.md) §2's: all three are in its pool, and a rated match draws its spawns from the seed rather than seating slot *n* on spawn *n*.

That count is a count of **archetypes**, which is the only thing this catalogue holds. A mission map is authored per mission and answers to that mission's document instead: it is not an archetype, it is not required to be multi-seat or balanced, and it is **not in the public catalogue** — it is resolved by mission id and cannot be selected in a skirmish. The ones that exist are listed under Mission maps below.

**Floors and ceilings are built, and the archetypes author both.** Every region carries a floor and may carry a ceiling — the Ventfront's tunnels run under a 520 m roof, the Kelp Labyrinth's under 700 m — and the terrain grid stores each per cell, so `Terrain.admits()` answers whether a hull at a given depth can be in a given place at all. Ground whose ceiling sits below its floor admits nothing at any depth, which is how solid rock is written. [systems-depth.md](systems-depth.md) §6 tracks what the simulation enforces, row by row. Read the verticality in the archetype descriptions below as ground you can sail into, and be stopped by.

### How a map is written

Authored data, never generated. `Terrain.demo()`'s own comment makes the case and it still holds: "an RTS simulation must be reproducible, and a seeded generator is one refactor away from not being." A map is a literal — regions, spawns, resource fields, hazard sites — with no procedural step anywhere in it.

A region is a **rectangle**, an **ellipse** or a **polygon**, and regions are painted in order so a later one overwrites an earlier one. A rectangle states a corner and a size. An ellipse is the one inscribed in those same four numbers, so rounding a box off is one word. A polygon states its corners in order, and the last joins back to the first; its outline may not cross or fold back on itself, and the map tests refuse one that does.

Rectangles were the whole vocabulary until issue #1106, on the argument that every layout above is corridors, plateaus, bands and quadrants, all rectangles or unions of them. The argument held for the layouts and failed for the maps: from the survey dolly, ground drawn only in boxes reads as a checkerboard, and its plateaus, trenches and vent lines read as authoring boxes rather than places. A shape is data like a rectangle, and nothing procedural draws one. Reshaping a region that shipped moves cells between biomes, and biome is PropagationFactor, so a new shape is new map content and never a balance lever.

**A cell belongs to the region whose shape contains its centre.** The grid is 250 m, the shapes are in metres, and that rule is what converts between them. The simulation keeps its grid — propagation reads a cell's PF, and the collision truth stays the cell grid ([three-layer-ocean.md](three-layer-ocean.md) §5) — so a curve or a slant still steps at 250 m. What a shape changes is the outline at the scale of the map, not the cell. The rule has three consequences an author should hold on to:

- Adjacent rectangles tile. Two bands meeting at 3,000 m divide the grid between them exactly once, so which biome a boundary cell ends up with is a fact about the geometry rather than about paint order. A rectangle's west and north edges are inside it; its east and south edges belong to the next rectangle along.
- A centre exactly on an ellipse's or a polygon's outline is inside it. Every 45° edge between two grid points runs through a diagonal of cell centres, and the rectangle's rule would hand them all to the shape on the east of the edge: a shape's mirror image would lose the mirror image of each, and a symmetric map would stop being symmetric along every slant. The cost is that two shapes sharing a slanted edge both claim the cells on it, and paint order decides, as it does wherever regions overlap.
- Every number a region states is a whole cell: a rectangle's corner and size, an ellipse's frame, a polygon's corners. A rectangle laid on cell boundaries paints exactly the metres it reads, and so does an edge of any shape that runs along a grid line. Every region in `sim/maps/` is written that way, and the map tests refuse one that is not. A rectangle that is not — one 1,600 m tall on a 250 m grid — is asking for something the grid cannot hold, and gets the whole cells whose centres are inside it: 1,500 m, not 1,600.

The rule the grid used until issue #157 was the other one: a cell was painted if the rectangle touched it *at all*. That is not a rounding detail, because biome is PropagationFactor. A band authored 1,600 m wide painted 2,000 m of cells — a 25% over-paint — and every over-painted cell carried sound at a rate no document described, priced into `pathPropagation` and therefore into detection. It also let the map edge clip a column on one flank that the opposite flank kept, which is how two maps that describe themselves as symmetric were not.

Regions may also set a **floor** and a **ceiling**. Both are optional: a region with neither is open water over the map's base seabed, which is what most of a map is. A floor is how deep the water goes there; a ceiling is rock above the water, 0 on open water and non-zero only for a roofed passage.

Because regions paint in order, terrain is authored the way it reads — the ground, then what was cut into it. The same property that lets a trench cut *through* a vent line in two lines of data lets a tunnel run *under* a ridge in two: paint the plateau, then paint a narrower region across it with a ceiling and a deeper floor. Read in order, that is a shelf with a hole bored through it.

A map may also **re-home an ambient species**. A species carries one working depth ([bestiary.md](bestiary.md) §4) and the Tetherjelly is documented with two homes; a map whose kelp is shallower than the duct names the species' Kelp Forest band, 250 m ±50 m, in its `ambientBands`, and every cluster on that map — seeded, placed by a mission, or released from a beat — rests there instead. Only a band the bestiary documents is admissible, and the map tests refuse any other. Marr Plateau is the one shipped map that does it. No skirmish map does, though the kelp on two of them is shallower than the duct: their Tetherjelly hangs at the duct over the deeper ground between.

A map may also name a **public landmark** ([#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637)): one approved environment model at a fixed anchor, yaw and scale, with the cells it stands on, written in a shared table keyed by the map's id, beside its ground and outside it. It is dressing, not ground. The simulation never reads it, and its state is read off those cells, so only a ground change the author wrote can ruin it. [graphics-standards.md](graphics-standards.md#1-model-backed-or-deliberately-procedural--no-third-path) gate 1 holds its rules. Sorrowgate's arch is the only one, drawn under the prologue's look alone: by the tutorial, and as a still copy wherever the campaign board's world draws Sorrowgate in detail ([sorrowgate-arch-study.md](sorrowgate-arch-study.md) §7).

A map may be named a **garden** ([#2381](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2381)), in a shared list beside the landmarks'. That is dressing as well, and the simulation never reads it. The client stands a garden's kelp in lines instead of scattering it ([art-direction.md](art-direction.md), "Environmental Shapes"), and leaves no wreck in one. The Furrow and the Kell Shoulder are the two. Marr Plateau names its gardens as bloom nodes, which grow as marked beds.

A region may be marked as a **room of a chapter-house** ([#2466](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2466)). It is for the ear alone and the simulation never reads it: the house's chord is heard in the marked rooms and nowhere else on that map ([audio-direction.md](audio-direction.md) §9, "Tuned water"). The mark is read only on a map the Rift places ([world-map.md](world-map.md) §7), since those are the maps whose regions the client holds. A house that stands 250 m proud of its slope needs no mark, because the mix finds it by the rise. The First, which stands as deep as the deepest crystal on its map, is the one that has it.

The ruleset does not care how deep a map goes. The depth bands mean the same thing on every map ([systems-depth.md](systems-depth.md) §1), and the maximum-floor constant is only a sanity ceiling on what a map may author, so a mistyped floor of 300,000 m fails a map test rather than producing a match.

A map's **spawn list is its player count**, which is why the Abyssal Rift Corridor has two and the others four. The old spawn logic computed corners from the map's width and height, which quietly assumed every map is a square — false the moment a corridor map exists.

A mission map is the one carve-out, and it is not a counter-example. It carries a single spawn because the player commands a single force; every other party in the water is placed by the mission, with its own hulls and its own standing, and the map never hears about them. Reading a mission map's spawn list as a player count is therefore correct and tells you almost nothing about how crowded the water is.

**A spawn and its Foundry stand on ground the map shaped.** Both seat at a fixed depth and cannot rise, so what is under a base is the author's statement about what that base opens on — and a statement about a base is a statement about the water column. Some region claiming the cell under it sets a floor or a ceiling. Deliberately not a floor that *differs* from the map's own: a base on the base seabed inside a region an author shaped is exactly what the paragraph above sanctions, and reading the rule that way condemns six legitimate placements across three maps.

Containment in *some* rectangle was the test until the rule was measured, and it was too weak to enforce itself: a rectangle that sets neither floor nor ceiling says nothing whatever about the water, so a gutter closed with a biome-only rectangle satisfied the rule while putting a loiter position back under a base. The map tests now carry that map as a fixture and assert the rule red against it, because a rule that cannot reject the fault it was written for is not a weaker rule, it is no rule.

Be honest about the reach this buys. Twenty of the twenty-three maps paint a full-extent background region that sets a floor, so the rule is trivially true everywhere on them. It binds for real on the other three, the skirmish maps, which paint only what they mean. What it buys on the twenty is that a background has to be a statement about the water column rather than a biome wash. A map-level `floorM` does not satisfy it, and that is not an oversight: every map sets one, so counting it would make the rule vacuously true everywhere — on the fixture above too, which is the rule switched off rather than widened.

**No map is exempt.** The Kelp Labyrinth was, until #2368: it stated its water column once, at the map level, and shaped no region near a spawn, so all eight of its placements failed the rule. Its terraces are ground the map shaped, and the map tests refused the exemption the moment it stopped being needed. Every spawn and Foundry in `sim/maps/` satisfies the rule, mission maps included, and the map tests refuse any that does not.

**Hazard sites are placed; two kinds are simulated.** Geothermal eruptions and resonance storms run a full lifecycle — see [hazards.md](hazards.md) for the status of all eight. A simulated hazard is drawn live, with a phase and a closing countdown ring; an inert site is drawn as a rim with a faint fill, the kelp field's treatment — not hatched, because a straight hatch line cannot follow the ground its rim conforms to ([#1554](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1554)), and not solid, because a solid marker would imply an effect that does not exist yet. Either way the site is visible from the first frame, which is what the telegraphing principle above requires.

### Where a bloom garden goes

A bloom node is a **bed**: the map authors a position and the simulation grows a full kelp
field on it ([systems-flora.md](systems-flora.md) §2). Two rules bind where one may be
authored, and both come from the same guard-rail — bloom-share is anchored to exposed ground
so that the quietest navy earns on the most reachable water ([systems-echo.md](systems-echo.md)
§10, [economy.md](economy.md) §9):

- **Shelf band, 0–400 m.** Asserted in `maps.test.ts`, for every archetype and every mission
  map. A garden over deeper water would hand the Commune a defensible economy and delete the
  counter-play the guard-rail is. The rule is read at the **node**, and the bed around it may
  be larger than the plateau under it — a 400 m radius on a 500 m shelf spreads past the rim,
  which is what a knoll with kelp on it looks like. What holds the guard-rail there is the
  other half of the rule, which binds the gardener rather than the ground: the share is paid
  only to a tender in the Shelf band ([systems-flora.md](systems-flora.md) §2), so working the
  rim from deep water earns nothing.
- **Nobody's apron.** A garden inside a base plateau is not contested ground, whatever its
  depth. Site one where more than one seat can reach it, and site the set symmetrically, so no
  seat is nearer to the map's income than another.

A skirmish map with no bloom node is a map where one navy has no economy of its own, so the
catalogue should not be all of them.

### Where an ordinary bed goes

A garden is a bed nobody may build on. The other kind is the bed a **bio-reactor** works, and
its requirements are the mirror image ([systems-flora.md](systems-flora.md) §2):

- **Deep enough to build on.** A structure seats at 600 m wherever the floor is, so a bed on
  Shelf-band ground refuses a reactor outright — which is the whole point of a garden and a
  defect in a map that authors nothing else. A skirmish map whose only beds are its gardens has
  no legal reactor site anywhere on it, and the commander's search says so silently: it returns
  nothing on every observation, and the account is unspendable rather than merely expensive.
- **Behind a base, not across a lane.** Kelp grips, and it grips unequally — Pelagia move
  freely, the Directorate tear through, the Consortium cut and the Knights snag worst of all
  ([hazards.md](hazards.md) §4). A bed laid over a crossing, or over a harvester's run to its
  home field, is a movement tax three navies pay and the fourth does not, which changes how the
  map is crossed rather than who earns on it.
- **One per seat, mirrored.** The gardens' rule for the gardens' reason. A bed a column out of
  place is an advantage handed to a seat.

A bed's standing crop is **240 Biomass however large the field is**, so radius is not an income
decision. It is a decision about how much water the bed hides and how much traffic it drags,
and those are the only two things it buys.

`Terrain.demo()` remains, explicitly as a **test fixture**: a hand-built grid with no spawns, resources or hazards, for tests that want ground whose PF landscape is not also under test.

### Mission maps

A mission map is authored the same way — a literal, regions painted in order — and is held to a different set of obligations, because a mission owns its own water. It is written against the mission's document, it carries whatever seats, spawns and empty resource lists that document asks for, and it is never offered to a player choosing a map. Balance does not apply to a chamber the player is scripted into.

| Mission map | Id | Landed | What it is |
| --- | --- | --- | --- |
| Sorrowgate | `sorrowgate` | #190 | 5,000 × 4,000 m. A court, a gate, and the water underneath it — [mission-sorrowgate.md](mission-sorrowgate.md) §11 |
| Face Six | `ninefold-face-six` | #251 | 4,000 × 3,000 m. A dying field, a fallen face, and a recovery writ — [mission-asset-recovery.md](mission-asset-recovery.md) §11 |
| The Upper Workings | `ninefold-workings` | #212 | 4,000 × 3,000 m. The producing Vein astride the layer, a filed audit, and one shift to thread them — [mission-shift-change.md](mission-shift-change.md) §11 |
| The Fourth Trench | `fourth-trench` | #212 | 3,000 × 5,000 m. A closed shortcut, rock walls, and two chambers of quiet water on the only road — [mission-baffle.md](mission-baffle.md) §11 |
| The Western Margin | `first-trench-margin` | #212 | 5,000 × 3,000 m. The trench country's top step, six sounds of somebody else's economy, and the layer as a door — [mission-exposure.md](mission-exposure.md) §11 |
| The Underworks | `holding-underworks` | #212 | 4,000 × 3,000 m. The Holding's wall, the roofed works beneath it, and a choice authored as terrain — [mission-tolerance.md](mission-tolerance.md) §11 |
| The Rim | `mouth-rim` | #212 | 6,000 × 4,000 m. The Mouth's edge: staging, slopes, terraces and the lip, entirely below the layer — [mission-prospect.md](mission-prospect.md) §11 |
| Board Country | `holding-board` | #212 | 3,000 × 2,500 m. The bottom of the Holding, the registry's arrays, and the Underway — [mission-item-nine.md](mission-item-nine.md) §11 |
| Marr Plateau | `marr-plateau` | #251 | 4,000 × 2,500 m. A garden terrace, a working day, and a survey — [mission-tend.md](mission-tend.md) §11 |
| The Attending Galleries | `attending-galleries` | #258 | 5,000 × 4,000 m. A gallery of sleepers, and the Ninth aimed at the Mouth — [mission-attendance.md](mission-attendance.md) §11 |
| The Third's Outer Formations | `outer-formations` | #298 | 5,000 × 4,000 m. Crystal country with no cover in it, and one strip that carries — [mission-aptitude.md](mission-aptitude.md) §11 |
| The Kell Shoulder | `kell-shoulder` | #212 | 5,000 × 3,000 m. Four kilometres between two gardens, under two of them bare rock, and a corridor across it — [mission-thin-water.md](mission-thin-water.md) §11 |
| The Banding Ground | `banding-ground` | #212 | 5,000 × 4,000 m. The upper Ninth above Sufficiency, eight animals on its walls, and one line across the bench — [mission-intake.md](mission-intake.md) §11 |
| The Furrow | `anholt-furrow` | #212 | 4,000 × 3,000 m. A cleft between two walls of rock, and one road down it to a garden and then a sill — [mission-deep-furrow.md](mission-deep-furrow.md) §11 |
| The Fourth's Foot | `fourth-foot` | #212 | 3,000 × 6,000 m. *Baffle*'s trench a kilometre longer, the Fan it opens into, and the dome on the Foot — [mission-the-dome.md](mission-the-dome.md) §11 |
| The Shallow Band | `shallow-band` | #212 | 5,000 × 4,000 m. The First Trench: a worked rim, the yards cut under it, and the axis falling away to 2,400 m — [mission-trench-awakening.md](mission-trench-awakening.md) §11 |
| The Upper Terraces | `upper-terraces` | #212 | 5,000 × 4,000 m. Two terraces facing each other across the head of the Ninth, the galleries under the southern one, and the channel leaving south — [mission-conclave-attending.md](mission-conclave-attending.md) §11 |
| The Rest | `the-rest` | #212 | 5,000 × 4,000 m. A trench head cut across crystal country, falling away from the Head at 1,600 m, with Hollow ground on both walls — [mission-nineteen.md](mission-nineteen.md) §11 |
| The First | `the-first` | #212 | 4,000 × 3,000 m. The Order's deepest chapter-house, entered under four roofs, and the First Chord still aimed down the trench — [mission-the-three.md](mission-the-three.md) §11 |
| The Fifth | `the-fifth` | #382 | 5,000 × 4,000 m. A crystal defile a kilometre wide, a trench at its south mouth, and a works order to close it — [mission-standing-wave.md](mission-standing-wave.md) §11 |

**A mission map is also a place in the atlas.** The continuous 3D world gives the Rift one metric frame, *x* east and *y* south as on every map, and places a mission map by its north-west origin, so its local metres are atlas metres minus that origin ([world-map.md](world-map.md) §7.2). Sorrowgate is the first placed, at (17,500, 40,500); the others keep their own grids and launch paths until each is migrated. Placement moves no cell: the literal, its regions and its numbers stay the mission document's.

**Each is specified in full in its own mission document** — regions, floors, the single spawn and the parties the mission seats around it — and that document, not this one, owns those numbers. The literals say so themselves: every one carries a `doc` field pointing back at its §11 *and* at this table, so a map and its row are meant to be read together.

Every mission map the bible specifies now exists. The last to land was Standing Wave's `the-fifth` (#382), whose §13 was a design agenda before it was a build list. The table above gives all twenty literals a row each, under the document that owns the map. The nine missions that reuse another mission's map unchanged have no row of their own: each one's §11 names the map it reuses and the document that owns it.

Sorrowgate is cut from Map Type 5's shape, which is what that archetype's *Ideal Use* line asks of it; it is not a Sunken Metropolis, and Map Type 5 stays *Not yet* in the archetype table, because ticking it would promise a four-seat competitive layout that nobody has written. It is the only one of the twenty cut from an archetype's shape. The other nineteen are authored to their missions: The Furrow says in its header that it is cut from no archetype, and The Fourth Trench, with The Fourth's Foot that extends it, shares only the corridor ground the Abyssal Rift Corridor is cut from ([mission-baffle.md](mission-baffle.md) §11), not that archetype's two-seat layout. A mission map answers to its mission, and none of the twenty could be offered to a player choosing a map.

### Three authoring faults the tests caught

All three were found by writing down an invariant rather than by looking at the map, and all three are the same shape: a spawn seated on ground the map did not intend.

- The Kelp Labyrinth's corner pressure pockets sat exactly on its corner spawns, which would have started two players in the deepest and loudest biome on the map.
- The Abyssal Rift Corridor's trench ran the full width, putting both bases inside PF 1.6 and making the opening a permanent broadcast. The trench is now *central*, with coral base aprons at either end — committing to the rift is something a player does, not something they wake up in.
- The Ventfront Divide seated all four Bastions and all four Foundries in a 250 m gutter no region painted, between the trenches at 1,000 m and the plateaus that began at 1,250 m. Every base on the default map opened in open water over the map's own 2,600 m seabed at PF 1.0, under plateaus whose comment promises 700 m of kelp and no room to lurk beneath a base. It survived for so long because it was *symmetric*: identical on all four seats, so the cell-by-cell symmetry assertion read 0 and nothing ever looked odd. The depth assertion could not see it either, because it asks only whether the water is deep enough for a 600 m structure, and 2,600 m is comfortably that. The rule above is what the third fault bought: the invariant that would have caught it is containment, not depth and not symmetry.

Related: [environments.md](environments.md) · [hazards.md](hazards.md) · [systems-echo.md](systems-echo.md) · [mission-sorrowgate.md](mission-sorrowgate.md)
