# Core System — Depth

> The Echo Layer is *what* you know. Depth is *what it costs* to go get it.

**Glossary:** See [Glossary](glossary.md) for authoritative term definitions (SIG, PF, HYD, PR, Resolution Tiers, Active Sonar, Silent Running, Echo Marks).

---

## 1. Premise

Maps are stacks, not planes. Every map is built from three vertical bands:

| Band | Range | Character |
| --- | --- | --- |
| **Shelf** | 0–400 m | Shallow, exposed, low value |
| **Mid-Water** | 400–1,800 m | The contested middle — where most factions live |
| **Abyssal** | 1,800 m+ | Highest value, highest cost |

Above the Shelf's first clear metres sits one more stripe that is not a band: **the Lid**,
the sour top ~150 m ([world.md](world.md)). It prices itself — §2's sour exposure — rather
than through PR, because it is not about what a hull is rated for; it is about what the
water up there is made of.

**Value increases with depth. So does the cost of being there.** The richest resource on the map — Resonance Crystal, the tech gate for every faction — is almost entirely Abyssal. Everyone must eventually descend, and each faction has a different, expensive answer to how.

Maps are stacks, not planes — and the stack is not the same height everywhere.

The three bands above are the **ruleset**: they say what 600 m means, and they mean the same thing on every map. How much water actually stands over a given patch of ground is **map data**. A trench floor may lie at 2,800 m while the plateau beside it stops at 380 m, and the band boundaries do not move to accommodate either.

Every point on a map therefore carries two numbers, not one:

| | What it is | The common case |
| --- | --- | --- |
| **Floor** | How deep the water goes before it becomes ground | The seabed |
| **Ceiling** | How shallow the water goes before it becomes ground | 0 m — open to the surface |

Between them is the water a hull may occupy. A hull at depth *D* fits at a point when **ceiling ≤ D ≤ floor**, and nowhere else.

Most ground has a ceiling of 0: open water from the surface down to the seabed. The other two cases are what the pair buys:

- **A ceiling deeper than its floor** — no water at all. Solid rock, a wall, the sheer side of a trench. Nothing fits at any depth.
- **A ceiling deeper than 0, with the floor deeper still** — a roofed passage. A tunnel under a ridge, a cavern mouth, an overhang. Water you can only be in by being *under* something, which means water nobody reaches by accident.

That last case is why this is a pair and not a single seabed depth. One number can describe a trench and a plateau, but it draws a tunnel as an open ditch — and [maps.md](maps.md) asks for caverns, for tunnels beneath the main lanes, and for vertical chokepoints. A map that cannot say "there is rock above this water" cannot say any of them.

### Depth also decides who can hear you

The bands price what being somewhere costs. The **thermocline** — the temperature boundary at 1,200 m — decides something else: which half of the map can hear you at all.

Sound crossing that boundary is cut to roughly a third. Sound running *along* it, inside the hundred metres either side where the water ducts, carries further than open water does. Two hulls on the same side of the layer hear each other normally; two hulls on opposite sides are nearly deaf to one another, whatever the biome between them.

This is the third thing depth means, and it is not a restatement of the first two. The bands say a raid into the Abyssal is expensive. The floor-and-ceiling pair says where a hull physically fits. The thermocline says that a fleet at 2,000 m and a fleet at 400 m are, acoustically, on different maps — and that the moment either one crosses 1,200 m, it is not. [systems-echo.md](systems-echo.md) §3 has the numbers and the geometry.

## 2. Pressure Rating (PR)

Every unit has a **Pressure Rating**. A unit operating below its PR takes **unhealable crush attrition** — damage that ignores repair and regeneration. Depth is not a hazard you route around; it is a resource you rent, on a clock.

- **Descent is fast and deafening.** Diving is quick, but it's loud — see [systems-echo.md](systems-echo.md) for how SIG scales with movement and construction. An order that dives a hull ends the Silent Running it finds, as its first dive begins, whether the hull was sent to a depth, along the floor or aboard a carrier. Silence asked for since that order is the newer instruction. It buys no quiet on the way down, and it holds through every other dive the order makes ([#2573](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2573)): one click over terraced ground is a dive at each drop. A harvester's loop is the exception. Its descents are as loud, and they leave the posture as it was.
- **Ascent is slow and silent.** Retreating to shallower water costs time, not noise.

Shallower is not the same as safer. Rising out of a deep raid does not make you louder — but crossing 1,200 m hands you to a different set of ears. Below the layer you were nearly inaudible to everything above it; above the layer you are audible to all of it, and nearly deaf to the ground you just left. The ascent is silent and it is still a decision.

### Ground you do not fit through

A hull whose depth is deeper than the floor beneath it does not fit there, and movement will not take it there: an order across a plateau stops at the plateau's edge rather than driving the hull into rock.

It does not stop for long. **Terrain may raise a hull. It may never lower one.** A hull standing in water shallower than its own depth rises, at the ordinary ascent rate, until it fits — and then carries on. The order is not cancelled and the hull's own depth order is not overwritten; the seabed simply holds it no deeper than the ground allows, and releases it when the ground falls away again.

The asymmetry is the one stated just above, applied to terrain. Ascent is slow and silent, so terrain lifting a hull spends the player's time and nothing else. Descent is fast and deafening, and below a hull's Pressure Rating it is fatal — so terrain that could push a hull *down* would be spending a commitment the player never made, and could feed a hull into crush attrition it never ordered. Nothing in this game should be able to do that on your behalf.

The consequence is that a passage roofed below the depth a hull holds is enterable only by a deliberate dive. Such a tunnel is not a shortcut you fall into; it is a route you have to read the map to find, and pay the loud descent to use. That is the right price for a path nobody can watch you take. Every shipped map keeps this for a hull that holds a depth. One following the floor was sent along the ground, and where the only way to its order lies under a roof it dives there on its own, as loud as an ordered dive and never below its rating (below, "A follower climbs and dives where its way does"). A roof over the depth a hull holds asks nothing of it: the Ventfront's tunnels and the Kelp Labyrinth's arches are roofed at 520 m, and a hull at the 600 m it works at passes under either on a plain order. The development-only crater lifts it, by the owner's choice on #1754: there a route may dive a hull under a roof on its own, as loud as an ordered dive and never below the hull's rating ([free-water-slice.md](free-water-slice.md) §9). Terrain itself still never lowers a hull, there or anywhere.

A roof holds a climb the way the seabed holds a dive. A hull rising under one stops at the ceiling, its depth order kept, and rises the rest of the way once it is out from under the roof: a tunnel is left by one of its ends, never through its roof. A hull already inside rock, because a span closed over it, is not pushed down into the water below, since terrain never lowers a hull; it is let out sideways, as any hull inside ground is (#1334). Rock that closes over a hull keeps its floor below the Lid, at 200 m, so the lift it starts ends in clean water rather than in the sour boundary (#1271).

### Steering along the ground

A move is an order in three dimensions: a point on the map and a depth to hold there
([ui-ux.md](ui-ux.md) §9 says how one click picks both). When that point lies on the ground
— within **100 m** (TUNABLE) of the floor beneath it — the move is also **floor-following**.
The hull makes for a fixed clearance, 30 m (TUNABLE), above the ground, and holds it once it
arrives, as the ground changes. On the way it goes only towards the depth its order's own
ground asks for (below, "On a level route"): up for free, because terrain already raises
hulls, and down at the ordinary loud descent rate, because a dive is a dive whoever asked
for it. Pointing at the ground *is* the order. The rule that nothing may spend a descent the
player never made survives because the player made this one: they sent the hull along the
floor rather than through the water above it.

**An order in three dimensions is not a volumetric pathfinder.** Routes are planned
in the map plane at the hull's current depth and reconsidered as depth changes.
They do not search for a climb or dive around an obstacle, but for a hull following the
floor that no level route brings to its order (below). Each terrain cell holds
one water interval; it cannot model two separate traversable layers at the same plan
position. Hull separation is planar too, and structures' footprints exclude hulls at
every depth, regardless of their rendered height. Every shipped map but the Kelp
Labyrinth keeps all of these limits, and a change that reaches another is amended here
first.

**On the Kelp Labyrinth hulls pass over and under each other**
([#2370](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2370)). Its corridors
are 1,800 m deep between the walls, so they have room for one fleet over another
([maps.md](maps.md), Map Type 2), and there the last two limits are lifted: two hulls hold
clear of each other, and a hull of a structure, as the view draws them. The rule and its
numbers are the crater's ([free-water-slice.md](free-water-slice.md) §9). Depth counts at
0.22, so two Corvettes about 360 m apart in depth can hold one point. A structure stands
there at the 600 m every skirmish map builds at, and what that leaves is mostly under it:
over a corridor a Corvette passes beneath any work from about 780 m down, and it passes
over only a Vent Tap or a Slipway without entering the Lid.

**A work holds a hull in depth as rock does.** A hull under one climbs no higher than its
foot, and one over it sinks no lower than its roof, until it is out of the footprint. A hull
whose depth order ends inside the work, or on the far side of it, is not let in. It waits at
the edge and climbs or dives there, and one already under or over is moved out beside it at
150 m/s (`SEPARATION.EASE_OUT_MPS`, TUNABLE). So a hauler rises beside its depot, and no
hull is thrown clear. An order ends where the ground lets it: a dive to 820 m over a 700 m
shelf ends on the shelf, beside a work's foot and never under it.

**Its routes stay in the plane.** Nothing there climbs a wall or dives behind one without an
order that lies up there or down there, and a silent hull keeps its silence, whether it
holds a depth or follows the floor, by a level route, to a place no deeper than it is.
Routes free to climb were tried too, and declined. Such a route takes a hull over the outer
wall where that is quicker, and dives it behind, at a descent's SIG 72
([systems-echo.md](systems-echo.md)). Sailed from nine starts on the ring to the corridor
behind the wall, the median hull sent loud takes 25 s either way in a Corvette, and 39 s for
49 in a Cruiser. Sent running silent they gain more, 28 s for 47 and 44 s for 94, and all 18
arrived with the silence broken: the route had spent what the player was saving. The way
over a wall is the player's own depth order.

The development-only crater of the [free-water slice](free-water-slice.md) lifts all
three limits, by the owner's choice on #1754 (its §9), and with them the rule above that
only a deliberate dive enters a roofed passage.

Three things end it. A new depth order replaces it, whether a move into open water or a
direct rise or dive, because the newer instruction is the player's current mind. So does a
task that keeps a depth of its own: an attack on a contact, which chases at the depth the
hull is on rather than down the seabed after it, and a harvest, whose loop orders its own
descents and climbs ([economy.md](economy.md) §7). Left for a task, the mode lets the hull
finish the climb or descent it is already making, and hold there. And ground that falls away
below the hull's Pressure Rating **disengages it**: the mode will ride a hull down to the
edge of what it is rated for and not one metre past, because a standing order that could
feed a hull into crush attrition would be the seabed spending the player's hull on their
behalf — the exact thing this document forbids terrain to do. A disengaged hull holds its
depth and says so. A hull still on its way stays engaged
([#2419](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2419)): it holds its
depth over such ground, climbs where the ground ahead needs it, and follows the floor again
behind it, so it dives again there. It disengages where it stops on such ground, by arriving
or by the player's Stop. Stood down for good over a pocket it only crossed, a hull came to
the next terrace a metre under the edge, and stood there with its order open. On its way
counts an attack-move that has stopped to fight, and a move a mission holds until the hold
ends.

Stop and hold position leave it standing. They halt the hull's course, not its station over
the ground.

Nor does it ever take a hull deeper than an order may: over ground below 3,000 m
(`DEPTH.MAX_M`; §6, *Map floor*) it stops at 3,000 m and holds there, still following, exactly
where a move to that line would put it. A move counts as on the ground there when it is within
100 m of that line, since 3,000 m is as deep as a click on that ground can order. The mode is
the player's order kept; it cannot reach water no order the player could give reaches (#1179).

"Up for free" needs the ground ahead as well as the ground below. A hull is refused a step onto
ground shallower than it is, and terrain lifts only a hull already over such ground, so a
follower that read only the floor beneath it would be stopped at the lip of every pit it had
followed into. So a follower under way reads the floor one cell ahead toward where it is
steering — its route's next waypoint, or its order once the waypoints run out — and holds its
clearance over the shallower of the two: it rises before the edge, at the silent ascent rate,
and crosses where it would otherwise be refused. Toward its route and not the straight line to
its order, because a route goes round ground the line crosses, and a hull that rose beside a
ridge it never crossed would dive back over nothing, loud (#1193).

**On a level route that reaches its order a hull goes one way in depth: towards what its
order's ground asks**
([#2385](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2385)). To a place no
shallower than it is it never climbs while the ground lets it by, with less than the 30 m
under it where it must, and it dives no deeper than that place asks. To a shallower one it
never dives. So it goes over a deep it only crosses, and past the corner of a wall its route
goes round, at its own depth. Each was a dive of a few metres to a few tens, and a silent
hull lost its silence to it; between floors closer together than the clearance a hull could
climb and dive for good. Ground that refuses the hull at the depth its route was made for is
such a corner. Ground it has sunk under since is not, and it rises. A hull stopped on the
way goes to the clearance over the ground it is on, and over a deep that is a dive.

**An order ends over its place's own ground**
([#2428](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2428)). A move is done
within 5 m of its point (`MOVEMENT.ARRIVAL_EPSILON_M`, TUNABLE). A hull following the floor
then lies at the depth of the ground it stopped over, and 3 m short of a shelf's edge that
is the deep beside it: a hull still climbing there turned back down, and a silent one level
with its shelf dived, and was heard. So such a hull sails on until it is over ground as deep
as its point's, and climbs first where that needs a climb. The same holds for a point in the
deep just off a shelf. The move still ends short where no way leads to its point, in a
crowd (below), and where something holds the hull in those last metres for five seconds
without a climb or a dive. A hull that has come within 5 m and then has its engine cut ends
it where it lies, though its fleet has shoved it farther off since.

**A follower climbs and dives where its way does**
([#2409](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2409)). A hull goes by a
level route wherever one at its depth reaches its order. Where none does, one following the
floor is routed through the depths as well: over the sill of the basin it is in, under a roof,
up its own terrace. Each leg of such a route has a depth, which the hull holds until that leg
is behind it, 30 m over the ground where the roof leaves room for that. The order keeps the
route to its end. It is searched again only where the ground changes, or once the hull has got
no nearer the next turn for a second, in the plan or in depth. Sent round a building, the hull
goes on with it from where that way comes back to it
([#2547](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2547)): a route knows no
buildings, and one searched from there led back into the same gap. Where the turn at which it
climbs or dives is shut, it does so as near that as it can get, within 500 m
(`MOVEMENT.BESIDE_TURN_M`, TUNABLE), or where it is, if nothing makes room for it to come nearer.
After five searches from one spot it does not do so again, and the others make room: shut in
by its fleet on the crater, one climbed to its next leg, sank back and climbed again for
good. On a dive to the depth of its next leg nothing pushes it onto ground shallower than
that.

**It climbs as late and as little as it can.** Shallow water costs such a route twice as
much for every 250 m (TUNABLE), so it goes round a wall it can go round, and takes the climb
to a wall's top at the end and not along it: up there more of the map hears a hull, and the
way back down is a dive. It never takes a hull below its Pressure Rating.

Read from the ground alone, step by step, this went wrong in three ways. The way out of a
basin on the Rift Corridor lies over a 1,400 m shelf and sets out over the basin's own
floor, and a hull that had climbed to it dived, lost it, and climbed again, for good, at a
descent's SIG 72 ([#2391](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2391)).
The water nearest a wall's top is in the tunnel through the wall, and the climb ended at its
roof ([#2394](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2394)). And the
straight line to the order was the only guess at where to climb, so a hull whose way led off
it stood beside the rock with its order open.

**A roof holds no climb for good**
([#2394](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2394)). A hull told to
rise to a depth keeps to its level route and rises on it. Where its order is out of reach
until it is up, the route ends at the nearest place it can get on with the climb, for the
straight line from there: not under a roof no higher than the hull, nor behind one from a
wall's top it would clear. Where a building or another hull covers that place it does so from as
near as it can get, as at a turn of a route through the depths. Led there by the foot of a wall,
or shoved under by its fleet, it can come to a roof all the same. A second later its route is
searched again, and ends at such a place or else in the nearest water with less of a roof, where
it climbs on.

### Round buildings, and into a crowd

A building's footprint keeps a hull out, and the hull slides round it to the side its course
leans to. **Where that side is shut, it takes the other**
([#2399](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2399),
[#2405](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2405)). Rock, the map's edge,
the next building and a craft's own carrier can each shut one. A hull that has stood for a second
beside a building, or at once in the notch between two, is sent round by whatever way is open
within about 1,500 m: to the farthest place on its route it can get to, and past any it has been
held at that lies so near. A hull asks for its way once a second at most, and one hull is given
one each sixtieth of a second, the one that has waited longest. A hull that slides round by
itself keeps its course. One that follows the floor sinks no deeper on a way round, since that
was found at the depth it had: out over the deep beside a shelf the rest of it was shut. But one
that attacks does where the rest has the water for it, since it has to come down to fire. Where
no way is found in some five seconds the move ends there, and in a gap that no hull fits it ends
at once ([#1361](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1361)): but not
before a climb or a dive under way is done, since there can be a way at the depth it ends at. An
order that lies in a footprint ends at its edge
([#1214](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1214)): at the nearest to its
point where the hull lies as deep as it would at that, over the same ground where it follows the
floor, or at the depth it was told; or with none such, at the nearest that has water for it.

**No move goes on for good**
([#2547](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2547)). Once anything has
put a hull out, its move ends where it is when it has come no nearer its order for five minutes
more than the way it has left takes it, whatever its searches find. But a chase, a craft's
flight, a hauler's rounds and a ship that boards a transport go on, and so does a hull that
nothing but the ground has held, which waits for that to open.

**A hull under way gives way to one at rest**
([#2545](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2545)). It slides round a
parked hull as it does round a building, and is sent round where several close the gap. A hull
overtaking another gives way too. On opposing courses each gives up the part of its step towards
the other, so a Light Scout cannot drive a Cruiser backwards. Hulls already overlapping at rest
still part, as when two launch at the same point. One that sets out from inside another draws
clear at 150 m/s (`SEPARATION.EASE_OUT_MPS`, TUNABLE) and moves nobody. On volumetric ground
([free-water-slice.md](free-water-slice.md) §9) a hull whose move has ended, but not its climb or
its dive, gives way to one that lies at its own depth. Where a climb or a dive takes a hull
farther into another than a quarter of the distance that keeps them apart (`SEPARATION.DEEP_IN`,
TUNABLE), both give way: in among its own packed fleet it had nowhere to go, and lay in one of
them for 20 s.

**Where no way leads round them, the others make room**
([#2547](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2547)). A hull can be shut in
by its own parked fleet, or shut out by one from a passage, a field, a transport or, as a craft,
its station. It then presses on along the way it would have without them, and each hull at rest
that it meets there gives up half of what they overlap, whatever its navy: spacing keeps a
formation off itself ([bestiary.md](bestiary.md) §4) and is not a wall to hold a passage with. It
looks again each second, and stops pressing as soon as there is a way. It sails on along the one
it is on then, and takes the new one only once something holds it again. It gives up where five
searches in a row find it held, and not while it comes on at a twentieth of its speed or more,
nor within a minute while one under way touches it as well (below). One that it has pushed onto
its own place, which was free, makes room there as well, but not for one of a fleet that one
order sent there: that ends beside its place (below), since the first of them may have got there
by then. It never presses on the transport it is boarding, nor on the ship it attacks. Nor do
those about that ship make room where coming nearer does the hull no good: it has that in its
gun's range but for the depth between them ([systems-combat.md](systems-combat.md) §8), and would
not reach it from right over it either, or will from where it is once it has come down. And none
make room where a building or the ground shuts the way as well. But where the water behind them
goes on past those 1,500 m it does press, since there may be another way from there. One told to
climb onto a shelf moves nobody at its foot, and waits until it is up; one told to fire on a ship
up there is let out of its berth, as it fires from below. A gap less than some 30 m wider than
the hull may not be seen, and count as none.

An order that can be done from beside its place is done from the nearest open water there, if
there is any, and moves nobody: a field is mined from 80 m off, a craft holds within 70 m of its
station, and a transport is boarded from any side. Where hulls at rest lie on all of that water
they make room there, and not at the place alone: a field on the edge of a shelf is mined from
the deep beside it. A hull that has come up against the ship it attacks goes round that to where
its gun reaches it: from the edge of a shelf to the deep beside it, and down.

**A hull under way is in nobody's way, but for one that it comes against.** It is gone by the
time the other is there. But of two that meet head-on in a gap each waited for the other to clear
it, and neither did. So a hull that stands goes round one under way that touches it and comes the
other way, as it does round a building. Where that shuts its way it waits for the other to sail
on: nobody at rest is moved aside for that, nor a climb begun short of its turn. But hulls that
are parked in a gap can hold the two against each other. So once it has made fifteen searches of
that kind on its way (`MOVEMENT.ROOM_TRIES`, TUNABLE), the other counts as one at rest to it, and
those that are make room. While one under way touches it, be it that it waits for that or presses
on, its move does not end before a minute of it: where two fleets crossed in a gap, one that gave
up in the crowd lay kilometres short of its order. One that waits at a gap while its fleet passes
through is held by none of them, and keeps its turn.

**Where others lie on its place, a move ends beside them**: at the free water nearest the place
that the hull can get to, and of what is about as near at the side it came from. Along the one
that lies there it slides on for as long as that brings it nearer. It looks twice, a second apart
or more, before it ends there, and goes on to the place if that is free by then. It has to come
to lie as deep as over the place: on the same ground where it follows the floor, or at the depth
it was told. For one of a fleet, all such water in the disk the fleet fills when packed (below)
is as near, and shut in there by the others it makes none of them move. From no more than its
radius outside that disk it goes no farther than once round it to come in, and pushes none of
them aside for that, but ends beside them: with walls about the place the last of eleven had
sailed 5 km round them to lie 90 m nearer. On volumetric ground only those count that it would
touch at the depth it is to lie at there: past the others it climbs or dives. No move ends so at
a turn where its route climbs or dives, since that can take it clear of them. There the others
make room.

**A way round shows a player nothing they have not met.** It is made of the hull's own navy's
buildings and hulls, and of what the hull has run into since its order. Another navy's ship or
building that it ran into counts as being where it was, until the hull is back beside that place
and finds it gone, or setting out. A hidden hull ahead bent the course, and a player saw their
own ship steer round empty water. Nor does it know what its player hears: a way that turned aside
for a true return and not for a phantom would tell the two apart
([systems-echo.md](systems-echo.md) §3). So among another navy's buildings a hull can be sent
round one into the next, and then round that. Nor does the order in which hulls are steered and
parted go by what lies elsewhere, or sinks there: for a dozen hidden ships 5 km off one of six
Cruisers ended 120 m from where it would have, and for one that sank 7 km off one of six
Corvettes 170 m. One thing is left: hulls of all navies wait in one line for their searches, so
one can be shown its way some sixtieths of a second later for what another navy's are looking
for.

**A fleet arrives together**
([#2400](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2400)). One click sends
a group to one point, and one hull has room there. So a move ends as well where a hull bound
for the same place is in the way: one nearer it that has arrived, or any once a second of
pressing brings this one no nearer, and so for a hull that lies on the place with orders of
its own. A hull that follows the floor and is not yet wholly on the ground its place is on
presses on for five seconds before it stops, since at the edge of a terrace it would sink
back. None stops where it would not lie as deep as at its place: it goes on to free water beside
where it does. Both count within the disk the group fills when it lies packed about the point, or
against one of the group that lies on the point itself: two Light Scouts meet 60 m apart, just
outside their packed disk. Farther out a hull goes on round the others. A fleet that has arrived
reads its idle SIG, and each hull goes on to its next leg.

A direct rise or dive ([ui-ux.md](ui-ux.md) §9) is a new depth order, not a new
course. It ends floor-following, offsets each hull's active depth target (or its current
depth when idle), and preserves its horizontal order and queue. Relative targets stop at
the map's order limits; absolute orders outside them remain refused. Both use the same
travel, noise, pressure and terrain rules, with no automatic dive around an obstacle.

An explicitly fixed-depth move carries its numeric depth through validation, queued
legs and replay, even inside the ordinary click's 100 m floor-following band.
Its endpoint must be inside the map and its open water column; an invalid endpoint
is refused whole, never clamped into a different destination. A queued fixed-depth
leg is checked again when it begins, against the public ground then present.
The independent preview in [free-water-slice.md](free-water-slice.md) §6 uses this
intent. Ordinary clicks and direct steps retain the shipped behaviour above, including
their noise, travel, pressure and queue rules; a legal endpoint still grants no
automatic climb or dive through an obstructed route.

### The other end of the column: sour exposure

The bottom of the column crushes what goes below its rating. The top poisons what floats
too high. A hull above **150 m** — inside the Lid ([world.md](world.md)) — runs a **sour
timer**: **20 seconds** of grace (TUNABLE), and then unhealable bleed at **1% of max hull
per second** (TUNABLE) on the same ledger as crush, until the hull descends below the Lid.
The timer does not reset the moment a hull dips under; it recovers over **30 seconds**
(TUNABLE) of clean water, so bobbing along the boundary is not free.

The mirror with crush is the design, not a coincidence:

- **Crush** is a bet — depth you are not rated for, priced per rating, and it can kill.
- **Sour** is a fact — water nothing is rated for, priced the same for every navy because
  the Lid predates all of them, and it can kill, because the Salinity Collapse was not a
  tax.

The grace window is what keeps the Lid a *desperate* transit rather than a wall: a route
over a fight, open to anyone, holdable by no one. It stacks with the Directorate's own
shallow penalty (§3) in the only way it can — a Directorate hull in the Lid is paying for
its physiology and for the water at once, and chose both.

## 3. Depth Access by Faction

Depth access is one of the two axes (with sound) that every faction's mechanics are built from. See [factions.md](factions.md) for full doctrine.

| Faction | Baseline PR | Depth Strategy |
| --- | --- | --- |
| **Bathyarch Consortium** | PR-2 | **Buys** access — cheapest refits in the game, but pays for every metre |
| **Pelagia Commune** | PR-1 | **Terraforms** access — poor refits, but Deepbloom structures slowly convert Abyssal tiles to habitable ground; they don't survive the deep, they change it |
| **Abyssal Directorate** | PR-3 | **Born to it** — no refit needed, free access to the map's richest third; the trade-off is shallow water poisons them (−20% speed, −15% HP above 400 m) |
| **Hadron Knights** | PR-2 | **Projects** access — instant refits paid in Resonance, and **Sounding Spire** structures grant allied units +1 PR within 600 m as a support ability |

The refits this table has always named are specified in [systems-progression.md](systems-progression.md) §2: one fleet-wide **Pressure Refit** of +1 PR, priced at a signature structure's 120 Crystal and bought on the Slipway's line, with the Consortium paying ×0.7 crystal, the Commune capped at PR-2, the Directorate offered nothing it does not already have, and the Knights buying it instantly in crystal alone and sounding the purchase at SIG 80.

### The baseline is what makes the weakness a trade

The **Baseline PR** column above is a floor, not a stat block: a hull whose own rating is
higher keeps it, and the baseline is simply the depth a navy is born rated for before it
buys, projects or terraforms a single metre.

It is load-bearing for the row below it. Crush attrition begins where a hull's rating runs
out, and the Directorate's poison begins on the Shelf — so for a PR-1 hull those two regions
are exact complements, and a Directorate scout without its navy's baseline would have had
nowhere in three kilometres of water to stand: crushing below 400 m, bleeding above it. The
PR-3 baseline is what turns "shallow water poisons them" from a hole into a choice, which is
why the two halves of §3 have to ship together.

### What "shallow water poisons them" means

The Directorate's weakness is the mirror of everyone else's: the rest of the Rift rents
depth it has not earned, and the Directorate rents *shallows* it was engineered out of.
Above 400 m — the Shelf, the same line the depth bands are drawn on — their hulls move at
**80% speed** and are **poisoned**, losing hull for as long as they stay.

The hull half is a **bleed with a floor**, not a stat debuff. A Directorate hull above the
line loses unhealable hull until it has lost 15% of its maximum, and then stops. Three
consequences follow, and all three are the point:

- **It can never kill them.** Crush attrition runs to zero, because renting depth is a bet
  and a bet can be lost. The shallows are not a bet — they are a region — so they price
  ground rather than lives. A Shelf that killed would be a map edge, not a weakness.
- **It is 15% once, not 15% per visit.** A hull that is already below the floor has nothing
  left for the water to take. Coming up the second time is free; it is the *first* metre
  above the line that is expensive.
- **Leaving does not refund it.** The hull is gone the way crushed hull is gone, and shows
  on the same unrecoverable segment of the health bar. Descending stops the bleeding; it
  does not undo it.

That is what makes the doctrine line true — *the Rift's most feared army can be beaten by
refusing to descend*. A defender who never leaves the Shelf forces the Directorate to come
up and pay, every engagement, for ground they cannot hold cheaply. What it does not do is
let the defender win by waiting: the price is bounded, and a Directorate commander who
accepts it arrives at 85% and still outnumbers you.

## 4. Depth as a Playable Ability

Depth access shows up directly as commander and unit abilities, not just as a passive stat:

- **Seeding** (Bloomwright Sefa Anholt, Pelagia Commune) — instantly converts a 400 m radius of Abyssal terrain to habitable, granting all friendly units +1 PR in the zone for 60 seconds. See [characters.md](characters.md).
- **Sounding Spires** (Hadron Knights) — standing structures that project +1 PR to allied units within 600 m, letting a comparatively fragile faction contest deep ground without redesigning its army.

## 5. Design Intent

Depth is the axis of **commitment**. A raid that goes deep goes in loud (the descent) and comes out slow (the ascent), which means every deep push is a real bet: you cannot both strike the richest ground on the map and retreat from it quickly. Combined with the Echo Layer, the two systems mean the same question is always on the table — *is what's down there worth what it will cost to get it, and to get back?*

## 6. Prototype Mapping

What the simulation scaffold implements against this document, so nobody re-implements
what exists or assumes what does not. Constants live in `DEPTH` in
`packages/shared/src/constants.ts`; the travel itself is
`packages/backend/src/sim/systems/depth.ts`.

| Doc concept | Prototype today | Implementation note |
| --- | --- | --- |
| Depth bands (§1) | **Implemented** | `DEPTH_BANDS`, and `depthBandFor()` in the shared echo module |
| Pressure Rating (§2) | **Implemented** | Per-unit `pressureRating`; crush attrition applied directly to hull so no future repair system can undo it |
| Depth as an order (§2) | **Implemented** | A move carries its depth (#1132): `Match.orderMove()` and `orderAttackMove()` take the click's ([ui-ux.md](ui-ux.md) §9), and a queued leg keeps its own. `Match.orderDepth()` is a depth alone, which the skirmish commander and the missions still give. Validated server-side; a depth outside the map is refused, not clamped, and a move carrying one is refused whole |
| Descent is fast and deafening (§2) | **Implemented** | 45 m/s, and a SIG floor of 72 — above every cruise SIG in the roster, below the ping's 95. An order's first dive breaks the Silent Running it finds, and a silence asked for since outlasts the rest (`DepthOrder.breaksSilence`, #2573). Re-asserting it mid-dive does not buy quiet. The harvest loop breaks none |
| Ascent is slow and silent (§2) | **Implemented** | 15 m/s, one third of the descent rate, and no SIG contribution at all. Compatible with Silent Running |
| Baseline PR per faction (§3) | **Implemented** | `FACTION_PRESSURE_BASELINE`, applied at spawn as a **floor** on the hull's own rating — a hull rated higher keeps it. Without it the Directorate's PR-3 line was prose, and a Directorate PR-1 hull had no depth in the water column where it was neither crushing nor poisoned |
| Sounding Spire rents depth (§3, §4) | **Implemented** | `STRUCTURE_AURAS.SOUNDING_SPIRE`; the grant is real while the aura holds and lost on leaving it |
| Directorate shallow-water penalty (§3) | **Implemented** | Speed in `movementSystem`, stacking multiplicatively with silent running, storms, currents and kelp; hull in `pressureSystem`, as a bleed to `DIRECTORATE_SHALLOW.HULL_FLOOR` that shares the unhealable ledger with crush. The 400 m line is `DEPTH_BANDS`' Shelf boundary rather than a number of its own |
| Pelagia Deepbloom terraforming (§3) | Not modelled | Requires terrain that can change band. The per-region floor is the substrate for it; what is missing is the ability to write to it mid-match |
| Commander abilities, e.g. Seeding (§4) | Not modelled | The commander-ability layer exists — `MissionCommanderAbility`, built for Marr's Convocation — but carries a speed term and a Silent Running immunity, not a PR grant or a band change, so Seeding's +1 PR zone has nothing to stand on |
| Map floor (§1) | **Implemented** | Per-region, authored in the map. `DEPTH.MAX_M` is the ruleset's ceiling on what may be *ordered* — `Match.applyDepth` refuses a deeper order — and the default fill for ground a map does not paint; a map may author a floor below it, and that is water no hull holds, which the Ninth's channel at 4,100 m is (#421; [world-map.md](world-map.md) §3; [mission-attendance.md](mission-attendance.md) §11) |
| Map ceiling (§1) | **Implemented** | Per-region, 0 on open water. Two skirmish maps author roofed passages: the Ventfront's flanking tunnels, and the Kelp Labyrinth's wall runs and pocket arches |
| Ground you do not fit through (§2) | **Implemented** | `movementSystem` routes around it: a hull whose straight course crosses ground that will not admit it at its depth searches the terrain grid (`pathfinding.ts`, A* over cells with `Terrain.admitsCell` as the one question) and follows the waypoints; each step is still resolved against the water column, at the precision its end is stored in (#2389), and slides along ground it grazes. A route is re-read on the Echo beat, when the ground changes, and when the hull's depth moves enough to change what admits it; a floor-follower's that ends short of its order, also the moment the hull is level with other ground, and any such route when others of its fleet, or a building, have held the hull off its next turn for a second ([#2395](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2395)), and when a hull is ordered to rise or has risen to a roof (#2394). An order the ground seals off is walked to the reachable cell nearest it, or by a hull that climbs there to the nearest it can climb from ([#2394](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2394)) |
| Thermocline (§1) | **Implemented** | Depth-dependent multiplier on detection, applied to contacts, Echo Marks and fauna hearing alike. `THERMOCLINE` in shared constants; the layer sits at 1,200 m and is not terrain, because it depends on both ends of a listening pair rather than on any cell |
| Terrain raises, never lowers (§2) | **Implemented** | `depthSystem` holds a hull no deeper than the ground allows, at the ascent rate, without touching its depth order. Fauna get the horizontal refusal only — they carry no depth order, so nothing would lift them again |
| Floor-following (§2) | **Implemented** | Engaged by a move whose depth is within `FOLLOW_FLOOR.ENGAGE_WITHIN_M` of the floor at its point, that floor read no deeper than `DEPTH.MAX_M` — `orderDepthAt` in the depth system, for an order as it is given and for a queued leg as it begins. Ended by a move into open water and by `Match.orderDepth()`, each of which sets a depth of its own; by an attack (`Match.orderAttackContact()`), which keeps the leg in flight; and by a harvest — `Match.orderHarvest()`, and every depth leg the harvest loop gives itself (`systems/harvest.ts`). The depth system retargets the hull each tick to the shallower of the local floor and the floor one cell ahead toward where it is steering (its next waypoint, else its order), minus `FOLLOW_FLOOR.CLEARANCE_M`, never deeper than `DEPTH.MAX_M`, and on a level route that reaches the order only towards the depth the order's own ground asks for (#2385), through the ordinary descent/ascent rates and the descent's SIG. Where no level route reaches the order, the route has a depth for each leg and the hull holds that (`wayThroughDepths` in `movement.ts`, #2409), on every map but the crater, whose routes climb and dive for every hull. Over ground past the hull's effective PR the leg is dropped and the hull holds its depth; it disengages there once it is no longer on its way (`underWay`, #2419). Its move ends over ground as deep as its point's (`isDone` in `movement.ts`, #2428) |
| Sour exposure under the Lid (§2) | **Implemented** | `LID` in shared constants; a third pass in `pressureSystem` on the crush ledger. Universal, faction-blind, and lethal; grace and recovery per this document. Hulls only — fauna are of the Drift, ordnance is in the water for seconds, and no map floor reaches the Lid for a structure to stand in |

The descent and ascent *rates* are TUNABLE — this document pins the asymmetry, not the
numbers. The asymmetry itself is not tunable: it is what §5 above is about.

---

## Related

- **[systems-echo.md](systems-echo.md)** — the acoustic axis
- **[three-layer-ocean.md](three-layer-ocean.md)** — the presentation revision that puts the bands on screen
- **[factions.md](factions.md)** — per-faction doctrine and depth economics
- **[characters.md](characters.md)** — commanders whose abilities manipulate depth directly
- **[environments.md](environments.md)** — biome-level PropagationFactor and terrain
- **[systems-progression.md](systems-progression.md)** — the Pressure Refit, and what each navy pays for it
