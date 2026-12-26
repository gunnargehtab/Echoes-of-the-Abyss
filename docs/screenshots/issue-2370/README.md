# Issue 2370: the camera's feel, and hulls over and under each other

The crater's camera eased, coasted, glided and followed a hull, and no shipped map's did
([#2370](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2370)). Now every match has it
([free-camera.md](../../free-camera.md) §4), and the Kelp Labyrinth takes two of the crater's three lifted limits
([systems-depth.md](../../systems-depth.md) §2).

## The camera, on Ventfront Divide

One scripted hand on `main` at `5eba71fef` and on this branch at `9ee1a4ac2`, by [pose.mjs](pose.mjs), on a software
rasteriser at 1440 by 900. "Largest frame" is the largest share of a step's travel that one frame took: 1 is a cut.

| Gesture | Before | After |
| --- | --- | --- |
| A 120 px flick up from the opening frame | Tilt 55 to 22 degrees, the eye 2,600 m out | Tilt 55 to 10 degrees, the eye 2,599 m out |
| 56 px back | Tilt 22 to 37 | Tilt 10 to 26 |
| 144 px across, let go moving | Turns 81 degrees, a cut | Turns 268 degrees, largest frame 0.5 |
| `Home` from that turn | 81 degrees round, a cut | 92 degrees round, largest frame 0.24 |
| Three wheel notches | 2,600 to 1,953 m, largest frame 0.36 | 2,600 to 1,954 m, largest frame 0.24 |
| A 192 px pan, let go moving | 304 m | 871 m |
| The same held still first | 303 m | 303 m |
| A double click on a hull | Selects it; the camera stays | Follows it |
| That hull, ordered along the ground | Keeps to the floor, 670 m deep; the camera stays | Keeps to the floor, 670 m deep; the camera holds within 0.59 m of it for 1,294 m |

[readings-before.json](readings-before.json) and [readings-after.json](readings-after.json) hold every step. The last
row's hull is a Light Scout.

![A 120 px flick up from the opening frame: before, the same hand on Shift and the middle button; after, a right drag that coasts and stops level](flick.jpg)

A focus on the seabed tilts no lower than 10 degrees, as before. A raised focus, or a followed hull, may look up until
the eye comes down to the ground. A hull sent out over deep water by the game's own clicks, from 10, 0, -20 and -60
degrees, by [tilt.mjs](tilt.mjs):

![A Caisson off Ventfront's shelf at High, its base on the edge and lanterns over it](tilt-high.jpg)

![The same at Low](tilt-low.jpg)

![A Cruiser on the Rim at High, a placed mission](tilt-mission.jpg)

**What an order means did not change.** A follow moves the picture and not the plane a click lands on, a click on
nothing is refused, and a rally or a building has to be on ground. In the client at `38e0339bb`, after a double click at
55 and at 30 degrees, a move lands within 25 m of a rally from every one of 437 points on the screen, those past the
map's edge among them. `packages/frontend/test/rendererCamera.test.ts` holds each, and `worldBorder.test.ts` that ground
past a mission's edge takes no order at any tilt. One gesture did change: a right press that slips more than 6 px was an
order, and turns the camera now.

NAV and MOVE 3D stay the study's own. With reduced motion the camera is instant, as before.

## Two hulls, one point

Two Caissons sent to one point over the Labyrinth's ring, one to 1,250 m and one to 700 m:

![From the side and from above: before, the second hull is pushed 90 m aside; after, one hangs over the other on one plumb line](stack.jpg)

| | Before | After |
| --- | --- | --- |
| Apart in plan, once still | 90 m | 0.4 m |
| Apart in depth | 550 m | 550 m |

## Why its routes stay in the plane

The crater's router would take this map's hulls over a wall and dive them behind it, at SIG 72, on a plain order. The
median of nine starts, sailed from the ring to the corridor behind the outer wall at 600 m:

| Hull | Sent loud: level, or free to climb | Sent silent: level, or free to climb | Silent hulls that arrived loud |
| --- | --- | --- | --- |
| Light Scout | 18 s, 18 s | 33 s, 25 s | none, or 5 of 9 |
| Corvette | 25 s, 25 s | 47 s, 28 s | none, or 9 of 9 |
| Cruiser | 49 s, 39 s | 94 s, 44 s | none, or 9 of 9 |

The free route is quicker for a silent hull because it gives the silence away.

`packages/backend/test/volumetricGround.test.ts` holds both rules, that a silent hull arrives silent, and that no other
shipped map lifts either limit.
