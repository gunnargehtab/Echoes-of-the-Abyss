# Issue 2453: a hull beside a wall is drawn beside it

A wall is drawn partly over the open water at its foot. The view lifted a hull in that water onto the drawn ground, up a
cliff to its top at worst, and left the hull's ring behind at its depth
([#2453](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2453)). Now the hull is drawn beside the wall at its
own depth, and its marks go with it. [art-direction.md](../../art-direction.md#camera--projection) has the rule, "A hull
beside a wall is drawn beside it".

**The target is the owner's pick of 28 December 2026**, over drawing every wall back into its own rock. All of it is a
software rasteriser's, so it guides and is not offered for acceptance. What it owes the GTX 1070 is on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

Two parts came after the owner accepted the rest as built, on the GTX 1070's frames of the same day
([#2462](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2462)): [where a beam starts](#its-beam) whose ship has its
bow in a wall, and [the ship under Sorrowgate's arch](#under-sorrowgates-arch), their pick too. The owner
accepted both as built on 29 December 2026, on [that card's frames](gpu/README.md#the-last-two-views).

![The owner's pick: two views of one ship at a cliff's foot. On the left the ship sits on the cliff's top and its ring at the foot; on the right ship, ring and beam are together at the foot](target.jpg)

Below, the old way is on the left and this change on the right, at 1,600 × 900 with the HUD: one match, one ship and one
camera, with the page switching between the two ([ships.mjs](ships.mjs)). The page's old way lifts a ship onto the ground
as it is drawn, within 23 m of where the game did.

![Four pairs: the Divide's corner from afar and from near, a corridor of the Labyrinth, and the Divide's corner at Low. On the left the ship is up the wall, out of the near view altogether, with its ring empty at the foot; on the right it lies in its ring, beside the wall, its beam along the floor](ships.jpg)

[along.webm](along.webm), 9 s, follows a Caisson 565 m along the rift's foot, 25 m off the cliff, the old way on the left and
the new on the right. It is one match's own snapshots played back twice ([clip.mjs](clip.mjs)), at the match's pace but at
eight stills a second, so it says nothing about the frame rate.

## How many hulls it was

24 Corvettes sailed along the floor of every shipped map for 240 s, a new order a minute, from 48 seeds on a skirmish map and
12 on a campaign map ([lift.mjs](../issue-2417/lift.mjs) `floor`, the simulation as at `45311f21b`). That is 9,216 hulls,
each read against the ground of either quality where the two differ. **A wall pushed 5,110 of them up by over 25 m as drawn
at Low, and 4,677 at High**, at one time or another. It pushes none so now:

| Ground | Hulls | Before | The most, before | Now | The most by a wall, now |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ventfront Divide at High, worn | 1,152 | 872 | 482 m | 0 | 9.9 m |
| Ventfront Divide at Low | 1,152 | 1,076 | 357 m | 0 | 9.0 m |
| Kelp Labyrinth at High, worn | 1,152 | 875 | 295 m | 0 | 9.0 m |
| Kelp Labyrinth at Low | 1,152 | 1,104 | 186 m | 0 | 9.0 m |
| Abyssal Rift Corridor | 1,152 | 1,081 | 299 m | 0 | 9.0 m |
| The 20 campaign maps | 5,760 | 1,849 | 152 m | 0 | 10.0 m |

Of 3,456 sent to 900 m and deeper over the three skirmish maps, 2,298 were pushed up so at Low and 1,747 at High, and of
as many sent to 600 m, 13 and 48. None is now.

- **4 m of what a wall still gives is the clearance** every hull is drawn at over its ground.
- **Bumps still lift a hull**, as they do in open water, by up to 21 m. One hull along the floor stands over 25 m up for it,
  on Anholt Furrow: 25.8 m, of which 15.8 is bump, 6 the wall and 4 the clearance.
- **A hull is drawn 22 to 70 m aside** in the middle case, by the map, and 178 m at most.

## Whether it jumps

A hull slides beside the wall as it sails. Over the same tracks, read at each of 60 ticks a second, one was set over by more
than 10 m in a tick 5 times at Low and 50 at High, 46 m at most. It happens where one clear water gives way to another, round
a corner. A first cut that drew a hull straight away from the wall did so 925 times at Low, by up to 177 m, mostly on gentle
slopes.
[besideWall.test.ts](../../../packages/frontend/test/besideWall.test.ts) reads every place a hull may be, on a lattice of
35 m over every map.

## A fleet in a narrow corridor

In a corridor one cell wide a fleet is drawn closer together than it sails, since every hull in it is drawn where the walls
leave clear water. At Low that is a strip about 10 m wide down the middle. Eight Corvettes sailed the Labyrinth's corridors
in company ([fleet.mjs](fleet.mjs)). Of the pairs within 150 m of one another, 1.4 % are drawn under 30 m apart at Low and
0.1 % at High. None are in the water, and none were drawn so before.

## Its beam

A ship by a wall may have its bow in it, and with the bow the lamp its beam starts from. A lamp in the ground was lifted
straight up out of it, which in a cliff is up the face, so the beam started in open water over the ship. It now starts at the
nearest place over the ground, up or back along the ship, and off a level floor it is lifted as before. With the bow in the
rock the rock takes the beam, and it shows again as the bow comes out.

![Three moments of the ship sailing along the rift with its bow in the rock, in two rows. Above, before: a yellow beam starts in open water beside the ship's ring and falls to the rift's floor. Below, built: no beam starts in the water, and the ship lies in its ring as before](beam.jpg)

How far off its lamp the beam starts, for the ships that a wall sets aside, 30 m off the floor and at eight headings
([lamps.mjs](lamps.mjs)):

| At High | Bow in the wall | Lifted: middle case, one in ten, most | Nearest: middle case, one in ten, most |
| --- | ---: | ---: | ---: |
| Ventfront Divide, worn | 1,939 of 4,271 | 91, 185, 290 m | 28, 35, 39 m |
| Kelp Labyrinth, worn | 2,568 of 5,772 | 65, 119, 259 m | 27, 33, 39 m |
| Abyssal Rift Corridor | 4,223 of 8,198 | 24, 63, 96 m | 20, 34, 37 m |

The GTX 1070's clip ([#2462](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2462)) also shows the beam change length
as the ship passes the rift's two chimneys, at 3.5 and 4.0 s. That is the chimneys' shadow
([A searchlight on a standing prop](../../art-direction.md#a-searchlight-on-a-standing-prop)): with nothing casting one
(`window.__perspectiveCastShadow(false)`), the same moments show it whole.

## Under Sorrowgate's arch

As the arch falls its whole row turns to rock in one tick, and a ship may be under it. The rock does not hold such a ship. It
raises it by 15 m of depth a second ([mission-sorrowgate.md](../../mission-sorrowgate.md) §9), and until then the ship is in
the rock itself. The fall was accepted with the ship carried up on the rock as it is drawn coming up, and left on top
([issue-2435](../issue-2435/README.md)). That is this page's fault at its largest. From the flight's own depth the ship stood
282 m over it as drawn, with its ring at the new wall's foot, and dropped down the wall in one frame as it sailed out.

So the rule holds there too, **the owner's pick of 28 December 2026** over carrying the ship up, with the cost of either way
before them. The ship goes out from under the arch in the 1.6 s before any rock is drawn, and stands beside the new wall at its
own depth.

![Four moments of an escort sailed under the arch, before the fall and at 1.6, 3.2 and 5 s after the change, in two rows. Above, as on main: the ship is drawn up on the rock as it rises, and its ring is left empty at the wall's foot. Below, this change: the ship is out from under the arch before the rock starts, and lies in its ring at the new wall's foot](arch.jpg)

[arch.webm](arch.webm), 7.5 s, is the fall both ways, `main` on the left and this change on the right, each a match's own
snapshots played back at its pace, eight stills a second ([arch.mjs](arch.mjs)). The counts are
[caught.mjs](caught.mjs)'s, over 11,250 places in the row at each depth:

| The ship's depth | Carried up, as drawn | Beside the wall | How far aside, in the middle case | At most | Across the middle, in one step |
| --- | ---: | ---: | ---: | ---: | ---: |
| 600 m | 95 m | 0 | 72 m | 191 m | 267 m |
| 1,000 m | 183 m | 0 | 80 m | 198 m | 285 m |
| 1,450 m, the flight's | 282 m | 0 | 90 m | 210 m | 305 m |

**It costs a leap of its own, the last column.** The ship is drawn on the side of the wall its place falls to, so one that
sails across the middle of the rock, about y 2,095, changes sides in one frame. From under the arch's marker, at y 2,125, it
is on the court's side, where the mission sends the flight next. The other way leaps too, about 280 m down the wall, by
whichever side the ship sails out.

**Asset Recovery closes rock over open water as well**, a stage of Face Six at T+11:30
([mission-asset-recovery.md](../../mission-asset-recovery.md) §9). Nothing falls there to watch: the rock is drawn whole in
one frame, and the ship is beside it in the same one (**recommended, taken**). Eased out over 1.6 s it would stand in rock
that is drawn already. At 1,120 m, as a ship that follows that floor sails, it goes 65 m aside in the middle case and 216 m
at most, where it was lifted 127 m. At 15 of 625 places it still is. At T+18:00 the whole face closes, 500 m square, and the
mission ends on that tick. No side of that is within 240 m of its middle, so there, at 180 of 1,875 places, a ship is lifted
as before.

A vent's blast may throw a ship into higher ground too, and it is brought out of that in the same way. Of 13,324 places 20 and
80 m into such ground, over every shipped map, a ship was lifted by over 25 m at 10,003. It is at 14 now.

## What stays at the true place

The rings that measure how far a hull is heard and hears, the scope and its section, since they measure the water. So does the
line of an attack order: the plan the server sends has no depth for it and no target, so it ends on the ground at the place the
order was given. The ring that answers the click closes on the ground under the target as it is drawn.

## Low

**The rule holds at Low too, which sets gate 6's "Low does not move" aside** ([graphics-standards.md](../../graphics-standards.md)).
The other way was to keep it to High until the look is accepted. But Low has the fault as often as High, and 21 of the 23
maps draw one ground at both. The owner took it at both on 28 December 2026.

**Each quality goes by the wall it draws.** High draws the Ventfront Divide and the Kelp Labyrinth worn, so a hull by a wall
there stands elsewhere at High than at Low, with its ring: 34 and 36 m apart in the middle case, 142 m at most
([apart.mjs](apart.mjs) `13`). One ground for both would keep them together, and at High would draw hulls out from walls that
are not drawn there.

Nothing else of Low moves. Two views of the Divide with no hull by a wall, at Low, before this change and after it
([framediff.mjs](../../../tools/render-stack/framediff.mjs) on the frames in [low/](low)), in 255ths:

| View | Two takes of one build | Before and after |
| --- | ---: | ---: |
| The gap between two bases | 0.15 | 0.18 |
| A plateau's flank | 0.03 | 0.02 |

## What it costs

3.5 to 4.4 µs for a hull under a wall and 0.2 to 0.4 for any other ([cost.mjs](cost.mjs)), twice a frame: for the hull and
for its ring. So a hundred hulls, a third of them by a wall, cost a third of a millisecond. A hull the camera follows is asked
about once more, and so is a selected hull under orders, with twice more for each leg given a depth. Finding where a beam
starts whose lamp is in the ground takes 20 µs, for 5 in the open, and a frame draws six beams at most. It adds no draw and no
triangle.
